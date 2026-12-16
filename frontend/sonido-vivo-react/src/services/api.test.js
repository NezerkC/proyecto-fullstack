import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeJwt } from '../test/jwtHelper'
import {
  AUTH_UNAUTHORIZED_EVENT,
  apiClient,
  cambiarEstadoCliente,
  homologarCategoria,
  normalizarProducto,
  obtenerCatalogoPublico,
  obtenerProductoPorCodigo,
  obtenerProductos,
  registrarUsuario,
} from './api'

describe('api service', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('maps legacy catalog categories to canonical MongoDB categories', () => {
    expect(homologarCategoria('Guitarras Acústicas')).toBe('Cuerdas')
    expect(homologarCategoria('Guitarras Eléctricas')).toBe('Cuerdas')
    expect(homologarCategoria('Bajos Eléctricos')).toBe('Cuerdas')
    expect(homologarCategoria('Baterías')).toBe('Percusion')
    expect(homologarCategoria('Percusión')).toBe('Percusion')
    expect(homologarCategoria('Teclados y Pianos')).toBe('Teclados')
    expect(homologarCategoria('Amplificadores')).toBe('Audio Pro')
    expect(homologarCategoria('Micrófonos')).toBe('Audio Pro')
    expect(homologarCategoria('Pedales de Efectos')).toBe('Audio Pro')
    expect(homologarCategoria('Estudio y Grabación')).toBe('Audio Pro')
    expect(homologarCategoria('Accesorios')).toBe('Accesorios')
    expect(homologarCategoria('Vientos')).toBe('Vientos')
  })

  it('normalizes backend and legacy products with consistent fields', () => {
    const normalized = normalizarProducto({
      codigo: 'G-FND-STRAT-01',
      nombre: 'Fender Stratocaster',
      categoria: 'Guitarras Eléctricas',
      precio_clp: 849990,
      stock_disponible: 5,
      especificaciones: { marca: 'Fender', modelo: 'Player', codigo_legacy: 'GE001' },
    })

    expect(normalized.categoria).toBe('Cuerdas')
    expect(normalized.subcategoria).toBe('Guitarras Eléctricas')
    expect(normalized.precio).toBe(849990)
    expect(normalized.precioClp).toBe(849990)
    expect(normalized.stock).toBe(5)
    expect(normalized.estado).toBe('ACTIVO')
    expect(normalized.codigoLegacy).toBe('GE001')
    expect(normalized.resenas).toEqual([])
  })

  it('queries public catalog with estado=ACTIVO and filters out DESCONTINUADO products', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          codigo: 'G-FND-STRAT-01',
          nombre: 'Stratocaster Activa',
          categoria: 'Cuerdas',
          precio_clp: 849990,
          stock_disponible: 4,
          estado: 'ACTIVO',
        },
        {
          codigo: 'G-FND-OLD-02',
          nombre: 'Modelo Descontinuado',
          categoria: 'Cuerdas',
          precio_clp: 199990,
          stock_disponible: 0,
          estado: 'DESCONTINUADO',
        },
      ],
    })

    const result = await obtenerCatalogoPublico({ categoria: 'Cuerdas' })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [calledUrl] = globalThis.fetch.mock.calls[0]
    expect(calledUrl).toContain('/public/products?')
    expect(calledUrl).toContain('categoria=Cuerdas')
    expect(calledUrl).toContain('estado=ACTIVO')
    expect(result.offline).toBe(false)
    expect(result.items).toHaveLength(1)
    expect(result.items[0].codigo).toBe('G-FND-STRAT-01')
  })

  it('falls back to homologated local catalog when backend is unreachable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch.mockRejectedValueOnce(new Error('Network error'))

    const cuerdas = await obtenerCatalogoPublico({ categoria: 'Cuerdas' })
    expect(cuerdas.offline).toBe(true)
    expect(cuerdas.items).toHaveLength(13)
    expect(cuerdas.items.every((item) => item.categoria === 'Cuerdas')).toBe(true)

    globalThis.fetch.mockRejectedValueOnce(new Error('Network error'))
    const vientos = await obtenerCatalogoPublico({ categoria: 'Vientos' })
    expect(vientos.offline).toBe(true)
    expect(vientos.items).toHaveLength(0)
  })

  it('resolves product detail online, handles 404, and supports offline fallback', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        codigo: 'MIC-SHU-SM58-01',
        nombre: 'Shure SM58',
        categoria: 'Audio Pro',
        precio_clp: 119990,
        stock_disponible: 10,
        estado: 'ACTIVO',
      }),
    })

    const online = await obtenerProductoPorCodigo('MIC-SHU-SM58-01')
    expect(online.offline).toBe(false)
    expect(online.notFound).toBe(false)
    expect(online.producto.nombre).toBe('Shure SM58')

    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Product not found' }),
    })
    const missing = await obtenerProductoPorCodigo('G-XXX-MISS-99')
    expect(missing.notFound).toBe(true)
    expect(missing.producto).toBeNull()

    vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch.mockRejectedValueOnce(new Error('Offline'))
    const offline = await obtenerProductoPorCodigo('GA001')
    expect(offline.offline).toBe(true)
    expect(offline.notFound).toBe(false)
    expect(offline.producto.codigo).toBe('GA001')
    expect(offline.producto.categoria).toBe('Cuerdas')
  })

  it('dispatches unauthorized event and clears storage on HTTP 401', async () => {
    const validToken = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', validToken)
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))

    const listener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, listener)

    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Token revoked' }),
    })

    await expect(apiClient('/admin/dashboard/metrics')).rejects.toMatchObject({
      status: 401,
      message: 'Token revoked',
    })

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('usuario')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, listener)
  })

  it('clears expired token before request and does not attach stale Authorization header', async () => {
    const expiredToken = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) - 60,
    })
    localStorage.setItem('token', expiredToken)

    const listener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, listener)

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    })

    await apiClient('/public/products')

    const [, fetchOptions] = globalThis.fetch.mock.calls[0]
    expect(fetchOptions.headers.Authorization).toBeUndefined()
    expect(localStorage.getItem('token')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, listener)
  })

  it('submits registration payload and exposes HTTP status on conflict', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({ message: 'Username already exists' }),
    })

    await expect(
      registrarUsuario({
        username: 'admin',
        email: 'admin@sonidovivo.cl',
        password: 'password123',
      })
    ).rejects.toMatchObject({ status: 409 })
  })
})

describe('api service: boletas y usuarios', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    localStorage.clear()
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('requests receipts with paging and the optional status filter', async () => {
    const { obtenerBoletas, obtenerBoletaDetalle } = await import('./api')

    await obtenerBoletas({ page: 2, size: 10, estado: 'LIQUIDADA' })
    expect(globalThis.fetch.mock.calls[0][0]).toBe('/api/v1/boletas?page=2&size=10&estado=LIQUIDADA')

    await obtenerBoletas()
    expect(globalThis.fetch.mock.calls[1][0]).toBe('/api/v1/boletas?page=0&size=20')

    await obtenerBoletaDetalle(1001)
    expect(globalThis.fetch.mock.calls[2][0]).toBe('/api/v1/boletas/1001')
  })

  it('builds the admin user payloads and omits an empty password on update', async () => {
    const { crearUsuarioAdmin, actualizarUsuarioAdmin, cambiarEstadoUsuario } = await import('./api')

    await crearUsuarioAdmin({
      username: ' ana ',
      email: 'ana@sonidovivo.cl',
      password: 'clave123',
      role: 'VENDEDOR',
      clienteId: ' ',
    })
    expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body)).toEqual({
      username: 'ana',
      email: 'ana@sonidovivo.cl',
      password: 'clave123',
      role: 'VENDEDOR',
      clienteId: null,
      activo: true,
    })

    await actualizarUsuarioAdmin(5, { role: 'ADMIN', email: 'ana@sonidovivo.cl', password: '', clienteId: '3' })
    const put = globalThis.fetch.mock.calls[1]
    expect(put[0]).toBe('/api/v1/admin/users/5')
    expect(put[1].method).toBe('PUT')
    expect(JSON.parse(put[1].body)).toEqual({ role: 'ADMIN', email: 'ana@sonidovivo.cl', clienteId: '3' })

    await cambiarEstadoUsuario(5, false)
    const patch = globalThis.fetch.mock.calls[2]
    expect(patch[0]).toBe('/api/v1/admin/users/5/status')
    expect(JSON.parse(patch[1].body)).toEqual({ activo: false })
  })

  it('obtenerProductos propagates API errors instead of using local products', async () => {
    globalThis.fetch.mockRejectedValue(new Error('API caída'))
    await expect(obtenerProductos({ size: 100 })).rejects.toThrow('API caída')
  })

  it('obtenerProductos returns an empty list when the API returns no products', async () => {
    globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => [] })
    await expect(obtenerProductos({ size: 100 })).resolves.toEqual([])
  })
})

describe('api service: refresh token rotation, 401 retry & logout (#26)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    localStorage.clear()
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('renews expired access token via /auth/refresh without logging out the user', async () => {
    const expiredAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) - 30,
    })
    const freshAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    localStorage.setItem('token', expiredAccess)
    localStorage.setItem('refreshToken', 'rt-old')

    const unauthorizedListener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, unauthorizedListener)

    globalThis.fetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          token: freshAccess,
          refreshToken: 'rt-new',
          username: 'admin',
          roles: ['ROLE_ADMIN'],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ totalProducts: 50 }),
      })

    const metrics = await apiClient('/admin/dashboard/metrics')

    expect(metrics).toEqual({ totalProducts: 50 })
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
    expect(globalThis.fetch.mock.calls[0][0]).toBe('/api/v1/auth/refresh')
    expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body)).toEqual({ refreshToken: 'rt-old' })
    expect(globalThis.fetch.mock.calls[1][0]).toBe('/api/v1/admin/dashboard/metrics')
    expect(globalThis.fetch.mock.calls[1][1].headers.Authorization).toBe(`Bearer ${freshAccess}`)
    expect(localStorage.getItem('token')).toBe(freshAccess)
    expect(localStorage.getItem('refreshToken')).toBe('rt-new')
    expect(unauthorizedListener).not.toHaveBeenCalled()

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, unauthorizedListener)
  })

  it('deduplicates multiple simultaneous 401 responses into a single /auth/refresh call', async () => {
    const validAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    const renewedAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 1800,
    })
    localStorage.setItem('token', validAccess)
    localStorage.setItem('refreshToken', 'rt-concurrent-1')

    let refreshCalls = 0
    globalThis.fetch.mockImplementation(async (url, opts = {}) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 15))
        return {
          ok: true,
          status: 200,
          json: async () => ({
            token: renewedAccess,
            refreshToken: 'rt-concurrent-2',
            username: 'admin',
            roles: ['ROLE_ADMIN'],
          }),
        }
      }

      if (opts.headers?.Authorization === `Bearer ${validAccess}`) {
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Access token expired' }),
        }
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({ url, ok: true }),
      }
    })

    const results = await Promise.all([
      apiClient('/admin/products'),
      apiClient('/admin/customers'),
      apiClient('/admin/dashboard/metrics'),
    ])

    expect(refreshCalls).toBe(1)
    expect(results).toHaveLength(3)
    expect(localStorage.getItem('refreshToken')).toBe('rt-concurrent-2')
  })

  it('retries only once without loops when the retried request still returns 401', async () => {
    const validAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    const renewedAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 1800,
    })
    localStorage.setItem('token', validAccess)
    localStorage.setItem('refreshToken', 'rt-1')

    const listener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, listener)

    globalThis.fetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Unauthorized first attempt' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          token: renewedAccess,
          refreshToken: 'rt-2',
          username: 'admin',
          roles: ['ROLE_ADMIN'],
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Still unauthorized after refresh' }),
      })

    await expect(apiClient('/admin/users')).rejects.toMatchObject({
      status: 401,
      message: 'Still unauthorized after refresh',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(3)
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, listener)
  })

  it('renews session and retries report download (descargarReporteMetricas) on 401', async () => {
    const { descargarReporteMetricas } = await import('./api')
    const validAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    const renewedAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 1800,
    })
    localStorage.setItem('token', validAccess)
    localStorage.setItem('refreshToken', 'rt-report-1')

    const fakeBlob = new Blob(['a,b\n1,2'], { type: 'text/csv' })
    globalThis.fetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Expired' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          token: renewedAccess,
          refreshToken: 'rt-report-2',
          username: 'admin',
          roles: ['ROLE_ADMIN'],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'attachment; filename="reporte.csv"' },
        blob: async () => fakeBlob,
      })

    const result = await descargarReporteMetricas('csv')

    expect(result.filename).toBe('reporte.csv')
    expect(globalThis.fetch).toHaveBeenCalledTimes(3)
    expect(globalThis.fetch.mock.calls[2][1].headers.Authorization).toBe(`Bearer ${renewedAccess}`)
  })

  it('closes session and emits unauthorized event when /auth/refresh fails', async () => {
    const validAccess = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    localStorage.setItem('token', validAccess)
    localStorage.setItem('refreshToken', 'rt-revoked')

    const listener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, listener)

    globalThis.fetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Expired access' }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Refresh token revoked' }),
      })

    await expect(apiClient('/admin/customers')).rejects.toMatchObject({
      status: 401,
      message: 'Refresh token revoked',
    })

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, listener)
  })

  it('calls PATCH /admin/customers/{id}/status via cambiarEstadoCliente', async () => {
    const token = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 900,
    })
    localStorage.setItem('token', token)
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: '7', activo: false }),
    })

    const updated = await cambiarEstadoCliente('7', false)

    expect(updated).toEqual({ id: '7', activo: false })
    const [url, options] = globalThis.fetch.mock.calls[0]
    expect(url).toContain('/admin/customers/7/status')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ activo: false })
  })
})

