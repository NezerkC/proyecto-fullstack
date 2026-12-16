import { PRODUCTOS_SONIDO_VIVO } from '../data/productos'
import { apiClient, apiFetchConSesion, notificarSesionExpirada } from './apiClient'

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

function normalizarTextoClave(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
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

export function homologarCategoria(categoria) {
  if (!categoria) return 'Accesorios'
  const clave = normalizarTextoClave(categoria)
  return CATEGORIA_NORMALIZADA_INDEX[clave] || categoria
}

/**
 * Alias de compatibilidad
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
    precio_clp: item.precio_clp ?? precio,
    stock_disponible: item.stock_disponible ?? stock,
    precioClp: item.precioClp ?? precio,
    stockDisponible: item.stockDisponible ?? stock,
  }
}

/**
 * Catálogo público (GET /public/products)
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
 */
export async function obtenerProductos(params = {}) {
  let queryString = ''
  if (typeof params === 'string') {
    queryString = params ? (params.startsWith('?') ? params : `?${params}`) : '?size=100'
  } else {
    const searchParams = new URLSearchParams({ size: 100, ...params })
    queryString = `?${searchParams.toString()}`
  }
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
 */
export async function ajustarStock(codigo, delta, motivo = 'INGRESO_PROVEEDOR') {
  return apiClient(`/admin/products/${encodeURIComponent(codigo)}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ delta: Number(delta), motivo }),
  })
}

/**
 * Cambiar estado de ciclo de vida del producto (PATCH /admin/products/{codigo}/status)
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
 * Descargar reporte de métricas en formato CSV, PDF o JSON (GET /admin/dashboard/export)
 */
export async function descargarReporteMetricas(format = 'csv', _isRetry = false) {
  const endpoint = `/admin/dashboard/export?format=${encodeURIComponent(format)}`
  const response = await apiFetchConSesion(endpoint, {}, _isRetry, {
    skipPublicFailThrow: false,
  })

  if (!response.ok) {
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
