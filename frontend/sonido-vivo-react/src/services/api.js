import { PRODUCTOS_SONIDO_VIVO } from '../data/productos'
import { extractUserFromToken, isTokenExpired } from '../utils/jwt'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export const AUTH_UNAUTHORIZED_EVENT = 'sonidovivo:unauthorized'
export const AUTH_SESSION_REFRESHED_EVENT = 'sonidovivo:session-refreshed'

export const CATEGORIAS_CATALOGO = [
  'Cuerdas',
  'Audio Pro',
  'Percusion',
  'Teclados',
  'Vientos',
  'Accesorios',
]

export const CATEGORIA_LEGACY_MAP = {
  'Guitarras Acústicas': 'Cuerdas',
  'Guitarras Eléctricas': 'Cuerdas',
  'Bajos Eléctricos': 'Cuerdas',
  'Baterías': 'Percusion',
  'Teclados y Pianos': 'Teclados',
  'Amplificadores': 'Audio Pro',
  'Micrófonos': 'Audio Pro',
  'Pedales de Efectos': 'Audio Pro',
  'Estudio y Grabación': 'Audio Pro',
  'Accesorios': 'Accesorios',
}

const CATEGORIA_NORMALIZADA_INDEX = Object.entries({
  ...CATEGORIA_LEGACY_MAP,
  Cuerdas: 'Cuerdas',
  'Audio Pro': 'Audio Pro',
  Percusion: 'Percusion',
  Percusión: 'Percusion',
  Teclados: 'Teclados',
  Vientos: 'Vientos',
  Accesorios: 'Accesorios',
}).reduce((acc, [key, value]) => {
  acc[normalizarTextoClave(key)] = value
  return acc
}, {})

const SKU_REGEX = /^[A-Z]{1,4}-[A-Z0-9]{2,5}-[A-Z0-9]{2,10}-[0-9]{2}$/

function normalizarTextoClave(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

export function homologarCategoria(categoria) {
  if (!categoria) return 'Accesorios'
  const clave = normalizarTextoClave(categoria)
  return CATEGORIA_NORMALIZADA_INDEX[clave] || categoria
}

let refreshPromise = null

function limpiarSesionEnStorage() {
  localStorage.removeItem('token')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('usuario')
}

function notificarSesionExpirada(endpoint, message) {
  limpiarSesionEnStorage()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(AUTH_UNAUTHORIZED_EVENT, {
        detail: { endpoint, message },
      })
    )
  }
}

function esEndpointAutenticacion(endpoint) {
  return (
    endpoint.startsWith('/auth/login') ||
    endpoint.startsWith('/auth/register') ||
    endpoint.startsWith('/auth/refresh') ||
    endpoint.startsWith('/auth/logout')
  )
}

function construirUsuarioDesdeAuth(data, fallbackUsername = '') {
  const claims = data?.token ? extractUserFromToken(data.token) : null
  return {
    username: data?.username || claims?.username || fallbackUsername,
    roles: data?.roles || claims?.roles || [],
    email: data?.email || claims?.email || null,
    clienteId: data?.clienteId ?? data?.customerId ?? claims?.clienteId ?? null,
  }
}

function guardarSesionEnStorage(data, fallbackUsername = '') {
  localStorage.setItem('token', data.token)
  if (data.refreshToken) {
    localStorage.setItem('refreshToken', data.refreshToken)
  }
  const userObj = construirUsuarioDesdeAuth(data, fallbackUsername)
  localStorage.setItem('usuario', JSON.stringify(userObj))
  return userObj
}

/**
 * Renueva la sesión llamando a POST /auth/refresh con deduplicación (single-flight):
 * múltiples 401 simultáneos comparten una única petición de renovación.
 */
export async function renovarSesion() {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = (async () => {
    const storedRefreshToken = localStorage.getItem('refreshToken')
    if (!storedRefreshToken) {
      const err = new Error('Tu sesión ha expirado. Inicia sesión nuevamente.')
      err.status = 401
      throw err
    }

    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: storedRefreshToken }),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      const err = new Error(
        errorBody.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
      )
      err.status = response.status
      err.body = errorBody
      throw err
    }

    const data = await response.json()
    if (!data?.token) {
      const err = new Error('Respuesta de renovación inválida del servidor')
      err.status = 401
      throw err
    }

    const nuevoRefreshToken = data.refreshToken || storedRefreshToken
    const userObj = guardarSesionEnStorage(
      { ...data, refreshToken: nuevoRefreshToken },
      data.username || ''
    )

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(AUTH_SESSION_REFRESHED_EVENT, {
          detail: {
            token: data.token,
            refreshToken: nuevoRefreshToken,
            usuario: userObj,
          },
        })
      )
    }

    return data.token
  })().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

/**
 * Cliente HTTP unificado con soporte Bearer token, renovación automática ante 401 / JWT vencido
 * (reintentando una sola vez) y cierre de sesión si la renovación falla.
 */
export async function apiClient(endpoint, options = {}, _isRetry = false) {
  const esAuth = esEndpointAutenticacion(endpoint)
  let token = localStorage.getItem('token')

  if (token && !esAuth && isTokenExpired(token)) {
    if (!_isRetry && localStorage.getItem('refreshToken')) {
      try {
        token = await renovarSesion()
      } catch (err) {
        notificarSesionExpirada(
          endpoint,
          err.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
        )
        if (endpoint.startsWith('/public/')) {
          token = null
        } else {
          throw err
        }
      }
    } else {
      notificarSesionExpirada(endpoint, 'Tu sesión ha expirado. Inicia sesión nuevamente.')
      token = null
    }
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(!esAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    if (response.status === 401 && !esAuth && !_isRetry && localStorage.getItem('refreshToken')) {
      try {
        await renovarSesion()
      } catch (err) {
        notificarSesionExpirada(
          endpoint,
          err.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
        )
        throw err
      }
      return apiClient(endpoint, options, true)
    }

    const errorBody = await response.json().catch(() => ({}))
    const campos = errorBody.fieldErrors ? Object.entries(errorBody.fieldErrors) : []
    const detalle = campos.length ? ` (${campos.map(([k, v]) => `${k}: ${v}`).join(', ')})` : ''
    const message = (errorBody.message || `Error HTTP: ${response.status}`) + detalle

    if (response.status === 401 && !esAuth) {
      notificarSesionExpirada(endpoint, message)
    }

    const error = new Error(message)
    error.status = response.status
    error.body = errorBody
    throw error
  }

  if (response.status === 204) return null
  return response.json()
}

/**
 * Autenticación de Usuario (Admin, Vendedor o Cliente)
 */
export async function loginUsuario(username, password) {
  const data = await apiClient('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  if (data?.token) {
    guardarSesionEnStorage(data, username)
  }
  return data
}

/**
 * Registro de nuevo usuario cliente (POST /auth/register)
 */
export async function registrarUsuario({ username, email, password }) {
  const data = await apiClient('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: username.trim(),
      email: email.trim(),
      password,
    }),
  })
  if (data?.token) {
    guardarSesionEnStorage(data, username.trim())
  }
  return data
}

/**
 * Cierre de sesión con revocación del refresh token en el servidor (POST /auth/logout)
 */
export async function cerrarSesionUsuario(refreshTokenParam) {
  const refreshToken = refreshTokenParam || localStorage.getItem('refreshToken')
  limpiarSesionEnStorage()
  if (!refreshToken) return
  try {
    await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
  } catch {
    // La sesión local ya quedó limpia aunque el backend no esté disponible
  }
}

/**
 * Alias de compatibilidad
 */
export const loginAdmin = loginUsuario

/**
 * Normaliza los productos devueltos por el backend Spring Boot o el catálogo local,
 * homologando categorías a las 6 categorías MongoDB y campos de precio/stock/estado.
 */
export function normalizarProducto(item) {
  if (!item) return item
  const espec = item.especificaciones || {}
  const precio = item.precioClp ?? item.precio_clp ?? item.precio ?? 0
  const stock = item.stockDisponible ?? item.stock_disponible ?? item.stock ?? 0
  const categoriaOriginal = item.categoria || ''
  const categoria = homologarCategoria(categoriaOriginal)
  const imagen = item.imagen || espec.imagen || 'GA001.jpg'
  const marca = item.marca || espec.marca || 'Sonido Vivo'
  const modelo = item.modelo || espec.modelo || ''
  const descripcion = item.descripcion || espec.descripcion || ''
  const subcategoria = item.subcategoria || espec.subcategoria || espec.tipo || categoriaOriginal || ''
  const codigoLegacy = item.codigoLegacy || espec.codigo_legacy || item.codigo || ''
  const stockCritico = item.stockCritico ?? espec.stock_critico ?? 3
  const estado = item.estado || (stock > 0 ? 'ACTIVO' : 'AGOTADO')
  const resenas = Array.isArray(item.resenas) ? item.resenas : []
  const tags = Array.isArray(item.tags) ? item.tags : []

  return {
    ...item,
    categoria,
    precio,
    stock,
    estado,
    imagen,
    marca,
    modelo,
    descripcion,
    subcategoria,
    codigoLegacy,
    stockCritico,
    especificaciones: espec,
    resenas,
    tags,
    // Compatibilidad con vistas
    precio_clp: item.precio_clp ?? precio,
    stock_disponible: item.stock_disponible ?? stock,
    precioClp: item.precioClp ?? precio,
    stockDisponible: item.stockDisponible ?? stock,
  }
}

/**
 * Catálogo público (GET /public/products)
 * Filtra estado ACTIVO por defecto y usa fallback homologado si el backend no responde.
 */
export async function obtenerCatalogoPublico(params = {}) {
  const estadoFiltro = params.estado === undefined ? 'ACTIVO' : params.estado

  try {
    const query = new URLSearchParams()
    if (params.page !== undefined) query.set('page', params.page)
    const size = params.size !== undefined ? params.size : 100
    query.set('size', size)
    if (params.categoria) query.set('categoria', homologarCategoria(params.categoria))
    if (estadoFiltro) query.set('estado', estadoFiltro)

    const queryString = query.toString() ? `?${query.toString()}` : ''
    const response = await apiClient(`/public/products${queryString}`)

    const rawList = Array.isArray(response)
      ? response
      : Array.isArray(response?.content)
        ? response.content
        : []

    let items = rawList.map(normalizarProducto)
    if (estadoFiltro) {
      items = items.filter((p) => p.estado === estadoFiltro)
    } else {
      items = items.filter((p) => p.estado !== 'DESCONTINUADO')
    }

    return { items, offline: false }
  } catch (error) {
    console.warn('API /public/products no disponible, usando fallback local:', error.message)
    let fallback = PRODUCTOS_SONIDO_VIVO.map(normalizarProducto)
    if (params.categoria) {
      const catObjetivo = normalizarTextoClave(homologarCategoria(params.categoria))
      fallback = fallback.filter((p) => normalizarTextoClave(p.categoria) === catObjetivo)
    }
    if (estadoFiltro) {
      fallback = fallback.filter((p) => p.estado === estadoFiltro)
    } else {
      fallback = fallback.filter((p) => p.estado !== 'DESCONTINUADO')
    }
    return { items: fallback, offline: true }
  }
}

/**
 * Detalle de un producto público (GET /public/products/{codigo})
 * Soporta resolución por código legacy y fallback offline homologado.
 */
export async function obtenerProductoPorCodigo(codigo) {
  const codigoLimpio = String(codigo || '').trim()
  if (!codigoLimpio) {
    return { producto: null, offline: false, notFound: true }
  }

  try {
    const data = await apiClient(`/public/products/${encodeURIComponent(codigoLimpio)}`)
    return { producto: normalizarProducto(data), offline: false, notFound: false }
  } catch (error) {
    if (error.status === 404) {
      if (!SKU_REGEX.test(codigoLimpio)) {
        const catalogo = await obtenerCatalogoPublico({ size: 100, estado: null })
        const matchLegacy = catalogo.items.find(
          (p) =>
            p.codigo?.toLowerCase() === codigoLimpio.toLowerCase() ||
            p.codigoLegacy?.toLowerCase() === codigoLimpio.toLowerCase()
        )
        if (matchLegacy) {
          return { producto: matchLegacy, offline: catalogo.offline, notFound: false }
        }
      }
      return { producto: null, offline: false, notFound: true }
    }

    console.warn(`API /public/products/${codigoLimpio} no disponible, usando fallback local:`, error.message)
    const fallback = PRODUCTOS_SONIDO_VIVO.map(normalizarProducto)
    const match = fallback.find(
      (p) =>
        p.codigo?.toLowerCase() === codigoLimpio.toLowerCase() ||
        p.codigoLegacy?.toLowerCase() === codigoLimpio.toLowerCase()
    )
    return { producto: match || null, offline: true, notFound: !match }
  }
}

/**
 * Registrar reseña de un producto (POST /store/reviews/{codigo})
 */
export async function agregarResenaProducto(codigo, { cliente, calificacion, comentario }) {
  const data = await apiClient(`/store/reviews/${encodeURIComponent(codigo)}`, {
    method: 'POST',
    body: JSON.stringify({
      cliente: String(cliente || '').trim(),
      calificacion: Number(calificacion),
      comentario: String(comentario || '').trim(),
    }),
  })
  return normalizarProducto(data)
}

/**
 * Obtener productos del catálogo administrativo (GET /admin/products)
 * Requiere ROLE_ADMIN o ROLE_VENDEDOR
 */
export async function obtenerProductos(params = {}) {
  let queryString = ''
  if (typeof params === 'string') {
    queryString = params ? (params.startsWith('?') ? params : `?${params}`) : '?size=100'
  } else {
    const searchParams = new URLSearchParams({ size: 100, ...params })
    queryString = `?${searchParams.toString()}`
  }
  // Sin respaldo local: si la API falla, el error llega a quien llama para mostrarlo.
  const response = await apiClient(`/admin/products${queryString}`)

  const rawList = Array.isArray(response)
    ? response
    : Array.isArray(response?.content)
      ? response.content
      : []

  return rawList.map(normalizarProducto)
}

/**
 * Obtener métricas agregadas del inventario (NoSQL Pipeline)
 */
export async function obtenerMetricas() {
  return apiClient('/admin/dashboard/metrics')
}

/**
 * Crear nuevo producto (POST /admin/products)
 */
export async function crearProducto(payload) {
  const body = {
    codigo: payload.codigo,
    nombre: payload.nombre,
    categoria: homologarCategoria(payload.categoria),
    precioClp: Number(payload.precioClp ?? payload.precio_clp ?? payload.precio),
    stockDisponible: Number(payload.stockDisponible ?? payload.stock_disponible ?? payload.stock),
    especificaciones: payload.especificaciones || {},
    tags: payload.tags || [],
  }

  return apiClient('/admin/products', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/**
 * Actualizar producto existente (PUT /admin/products/{codigo})
 */
export async function actualizarProducto(codigo, payload) {
  const body = {
    nombre: payload.nombre,
    categoria: homologarCategoria(payload.categoria),
    precioClp: Number(payload.precioClp ?? payload.precio_clp ?? payload.precio),
    stockDisponible: Number(payload.stockDisponible ?? payload.stock_disponible ?? payload.stock),
    especificaciones: payload.especificaciones || {},
    tags: payload.tags || [],
  }

  return apiClient(`/admin/products/${encodeURIComponent(codigo)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/**
 * Ajustar stock atómicamente ($inc) (PATCH /admin/products/{codigo}/stock)
 * delta: número positivo o negativo
 * motivo: 'VENTA_DIRECTA_MOSTRADOR' | 'DEVOLUCION_CLIENTE' | 'MERMA_AVERIA' | 'INGRESO_PROVEEDOR'
 */
export async function ajustarStock(codigo, delta, motivo = 'INGRESO_PROVEEDOR') {
  return apiClient(`/admin/products/${encodeURIComponent(codigo)}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ delta: Number(delta), motivo }),
  })
}

/**
 * Cambiar estado de ciclo de vida del producto (PATCH /admin/products/{codigo}/status)
 * estado: 'ACTIVO' | 'AGOTADO' | 'DESCONTINUADO'
 */
export async function cambiarEstadoProducto(codigo, estado) {
  return apiClient(`/admin/products/${encodeURIComponent(codigo)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ estado }),
  })
}

/**
 * Descontinuar producto (DELETE /admin/products/{codigo})
 */
export async function descontinuarProducto(codigo) {
  return apiClient(`/admin/products/${encodeURIComponent(codigo)}`, {
    method: 'DELETE',
  })
}

/**
 * Reajustar precios masivamente (POST /admin/operations/price-adjustment)
 */
export async function reajustarPrecios(porcentaje, categoria, motivo) {
  const body = {
    porcentaje: Number(porcentaje),
    categoria: categoria ? homologarCategoria(categoria) : null,
    motivo: motivo || 'Ajuste general de catálogo',
  }
  return apiClient('/admin/operations/price-adjustment', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/**
 * Obtener clientes desde Oracle (GET /admin/customers)
 */
export async function obtenerClientes() {
  return apiClient('/admin/customers')
}

/**
 * Crear cliente en Oracle (POST /admin/customers)
 */
export async function crearCliente(cliente) {
  return apiClient('/admin/customers', {
    method: 'POST',
    body: JSON.stringify(cliente),
  })
}

/**
 * Actualizar cliente en Oracle (PUT /admin/customers/{id})
 */
export async function actualizarCliente(id, cliente) {
  return apiClient(`/admin/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(cliente),
  })
}

/**
 * Registrar venta administrativa / POS (POST /admin/operations/sales)
 */
export async function registrarVentaAdmin(saleData) {
  const body = {
    customerId: String(saleData.customerId),
    productCode: saleData.productCode,
    quantity: Number(saleData.quantity),
    unitPriceClp: Number(saleData.unitPriceClp),
  }
  return apiClient('/admin/operations/sales', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/**
 * Registrar compra online del cliente (POST /store/sales)
 */
export async function registrarCompraCliente(saleData) {
  const body = {
    customerId: String(saleData.customerId),
    productCode: saleData.productCode,
    quantity: Number(saleData.quantity),
    unitPriceClp: Number(saleData.unitPriceClp),
  }
  return apiClient('/store/sales', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/**
 * Ejecutar liquidación de clientes en Oracle PL/SQL (POST /admin/operations/liquidations)
 */
export async function ejecutarLiquidacion(processDate) {
  const query = processDate ? `?processDate=${encodeURIComponent(processDate)}` : ''
  return apiClient(`/admin/operations/liquidations${query}`, {
    method: 'POST',
  })
}

/**
 * Calcular descuento de cliente en Oracle PL/SQL (GET /admin/operations/discount)
 */
export async function calcularDescuento(customerId, grossAmountClp) {
  return apiClient(
    `/admin/operations/discount?customerId=${encodeURIComponent(customerId)}&grossAmountClp=${encodeURIComponent(grossAmountClp)}`
  )
}

/**
 * Listar boletas (GET /boletas). ADMIN y VENDEDOR ven todas; CLIENTE solo las propias.
 * estado: 'PENDIENTE' | 'LIQUIDADA' | 'ANULADA' (opcional). Devuelve un arreglo, más nuevas primero.
 */
export async function obtenerBoletas({ page = 0, size = 20, estado } = {}) {
  const query = new URLSearchParams({ page, size })
  if (estado) query.set('estado', estado)
  const response = await apiClient(`/boletas?${query.toString()}`)
  return Array.isArray(response) ? response : []
}

/**
 * Detalle de una boleta con sus líneas (GET /boletas/{id}). El id es ID_VENTA del listado.
 */
export async function obtenerBoletaDetalle(id) {
  return apiClient(`/boletas/${encodeURIComponent(id)}`)
}

/**
 * Listar cuentas de usuario persistidas en Oracle (GET /admin/users). Solo ADMIN.
 */
export async function obtenerUsuarios() {
  const response = await apiClient('/admin/users')
  return Array.isArray(response) ? response : []
}

/**
 * Crear cuenta de usuario (POST /admin/users). role: ADMIN | VENDEDOR | CLIENTE.
 */
export async function crearUsuarioAdmin({ username, email, password, role, clienteId }) {
  return apiClient('/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      username: String(username || '').trim(),
      email: String(email || '').trim(),
      password,
      role,
      clienteId: String(clienteId || '').trim() || null,
      activo: true,
    }),
  })
}

/**
 * Actualizar rol, correo, cliente vinculado o clave de una cuenta (PUT /admin/users/{id}).
 * La clave vacía no se envía para conservar la actual.
 */
export async function actualizarUsuarioAdmin(id, { role, email, password, clienteId }) {
  const body = {
    role,
    email: String(email || '').trim(),
    clienteId: String(clienteId || '').trim() || null,
  }
  if (password) body.password = password
  return apiClient(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/**
 * Activar o desactivar una cuenta (PATCH /admin/users/{id}/status).
 */
export async function cambiarEstadoUsuario(id, activo) {
  return apiClient(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ activo: Boolean(activo) }),
  })
}

/**
 * Descargar reporte de métricas en formato CSV, PDF o JSON (GET /admin/dashboard/export)
 */
export async function descargarReporteMetricas(format = 'csv', _isRetry = false) {
  const endpoint = `/admin/dashboard/export?format=${encodeURIComponent(format)}`
  let token = localStorage.getItem('token')

  if (token && isTokenExpired(token)) {
    if (!_isRetry && localStorage.getItem('refreshToken')) {
      try {
        token = await renovarSesion()
      } catch (err) {
        notificarSesionExpirada(
          endpoint,
          err.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
        )
        throw err
      }
    } else {
      notificarSesionExpirada(endpoint, 'Tu sesión ha expirado. Inicia sesión nuevamente.')
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.')
    }
  }

  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    headers,
  })

  if (!response.ok) {
    if (response.status === 401 && !_isRetry && localStorage.getItem('refreshToken')) {
      try {
        await renovarSesion()
      } catch (err) {
        notificarSesionExpirada(
          endpoint,
          err.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
        )
        throw err
      }
      return descargarReporteMetricas(format, true)
    }

    const errorBody = await response.json().catch(() => ({}))
    const message = errorBody.message || `Error al exportar métricas (${response.status})`
    if (response.status === 401) {
      notificarSesionExpirada(endpoint, message)
    }
    throw new Error(message)
  }

  const disposition = response.headers.get('Content-Disposition') || ''
  let filename = `sonidovivo-metrics.${format}`
  const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
  if (match && match[1]) {
    filename = match[1].replace(/['"]/g, '').trim()
  }

  const blob = await response.blob()
  return { blob, filename }
}
