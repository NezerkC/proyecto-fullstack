import { extractUserFromToken, isTokenExpired } from '../utils/jwt'

export const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export const AUTH_UNAUTHORIZED_EVENT = 'sonidovivo:unauthorized'
export const AUTH_SESSION_REFRESHED_EVENT = 'sonidovivo:session-refreshed'

let refreshPromise = null

export function limpiarSesionEnStorage() {
  localStorage.removeItem('token')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('usuario')
}

export function notificarSesionExpirada(endpoint, message) {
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

export function guardarSesionEnStorage(data, fallbackUsername = '') {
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
 * Ejecuta fetch autenticado con renovación previa si el JWT expiró y reintento único ante 401.
 */
export async function apiFetchConSesion(endpoint, options = {}, _isRetry = false, { skipPublicFailThrow = true } = {}) {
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
        if (endpoint.startsWith('/public/') && skipPublicFailThrow) {
          token = null
        } else {
          throw err
        }
      }
    } else {
      notificarSesionExpirada(endpoint, 'Tu sesión ha expirado. Inicia sesión nuevamente.')
      if (!skipPublicFailThrow) {
        throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.')
      }
      token = null
    }
  }

  const headers = {
    ...(!esAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok && response.status === 401 && !esAuth && !_isRetry && localStorage.getItem('refreshToken')) {
    try {
      await renovarSesion()
    } catch (err) {
      notificarSesionExpirada(
        endpoint,
        err.message || 'Tu sesión ha expirado. Inicia sesión nuevamente.'
      )
      throw err
    }
    return apiFetchConSesion(endpoint, options, true, { skipPublicFailThrow })
  }

  return response
}

/**
 * Cliente HTTP JSON unificado con soporte Bearer token, renovación automática ante 401 / JWT vencido
 * (reintentando una sola vez) y cierre de sesión si la renovación falla.
 */
export async function apiClient(endpoint, options = {}, _isRetry = false) {
  const esAuth = esEndpointAutenticacion(endpoint)
  const response = await apiFetchConSesion(
    endpoint,
    {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    },
    _isRetry
  )

  if (!response.ok) {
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
