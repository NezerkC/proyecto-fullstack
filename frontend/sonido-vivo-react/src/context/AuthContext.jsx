import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  AUTH_SESSION_REFRESHED_EVENT,
  AUTH_UNAUTHORIZED_EVENT,
  cerrarSesionUsuario,
  loginUsuario,
  registrarUsuario,
} from '../services/api'
import {
  extractUserFromToken,
  getTokenRemainingMs,
  isTokenExpired,
} from '../utils/jwt'

const AuthContext = createContext(null)
const MAX_TIMEOUT_MS = 2_147_483_647

function readStoredSession() {
  const storedToken = localStorage.getItem('token') || ''
  const storedRefreshToken = localStorage.getItem('refreshToken') || ''

  if (!storedToken) {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('usuario')
    return { token: '', refreshToken: '', usuario: null, expiredOnHydrate: false }
  }

  if (isTokenExpired(storedToken) && !storedRefreshToken) {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('usuario')
    return { token: '', refreshToken: '', usuario: null, expiredOnHydrate: true }
  }

  let storedUser = null
  const rawUser = localStorage.getItem('usuario')
  if (rawUser) {
    try {
      storedUser = JSON.parse(rawUser)
    } catch {
      storedUser = null
    }
  }

  if (!storedUser) {
    storedUser = extractUserFromToken(storedToken)
  }

  return {
    token: storedToken,
    refreshToken: storedRefreshToken,
    usuario: storedUser,
    expiredOnHydrate: false,
  }
}

export function AuthProvider({ children }) {
  const [initialSession] = useState(() => readStoredSession())
  const [token, setToken] = useState(initialSession.token)
  const [refreshToken, setRefreshToken] = useState(initialSession.refreshToken)
  const [usuario, setUsuario] = useState(initialSession.usuario)
  const [sessionExpired, setSessionExpired] = useState(initialSession.expiredOnHydrate)

  const logout = useCallback(({ expired = false, skipServerLogout = false } = {}) => {
    const currentRefreshToken = localStorage.getItem('refreshToken') || ''
    setToken('')
    setRefreshToken('')
    setUsuario(null)
    setSessionExpired(Boolean(expired))
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('usuario')

    if (!skipServerLogout && currentRefreshToken) {
      void cerrarSesionUsuario(currentRefreshToken)
    }
  }, [])

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false)
  }, [])

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
    } else {
      localStorage.removeItem('token')
    }
  }, [token])

  useEffect(() => {
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken)
    } else {
      localStorage.removeItem('refreshToken')
    }
  }, [refreshToken])

  useEffect(() => {
    if (usuario) {
      localStorage.setItem('usuario', JSON.stringify(usuario))
    } else {
      localStorage.removeItem('usuario')
    }
  }, [usuario])

  // Solo cerrar sesión por expiración local del access token cuando NO existe refreshToken
  useEffect(() => {
    if (!token || refreshToken) return undefined

    if (isTokenExpired(token)) {
      logout({ expired: true, skipServerLogout: true })
      return undefined
    }

    const remainingMs = getTokenRemainingMs(token)
    if (remainingMs === null) return undefined

    const timerId = window.setTimeout(() => {
      logout({ expired: true, skipServerLogout: true })
    }, Math.min(remainingMs, MAX_TIMEOUT_MS))

    return () => window.clearTimeout(timerId)
  }, [token, refreshToken, logout])

  // Sincronizar estado cuando apiClient renueva automáticamente la sesión con /auth/refresh
  useEffect(() => {
    const handleRefreshed = (event) => {
      const detail = event?.detail || {}
      if (detail.token) {
        setToken(detail.token)
      }
      if (detail.refreshToken !== undefined) {
        setRefreshToken(detail.refreshToken || '')
      }
      if (detail.usuario) {
        setUsuario(detail.usuario)
      }
      setSessionExpired(false)
    }

    window.addEventListener(AUTH_SESSION_REFRESHED_EVENT, handleRefreshed)
    return () => {
      window.removeEventListener(AUTH_SESSION_REFRESHED_EVENT, handleRefreshed)
    }
  }, [])

  // Escuchar eventos globales de fallo definitivo de sesión (401 tras fallar la renovación)
  useEffect(() => {
    const handleUnauthorized = () => {
      logout({ expired: true, skipServerLogout: true })
    }

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [logout])

  const login = async (username, password) => {
    const res = await loginUsuario(username, password)
    if (res?.token) {
      const claims = extractUserFromToken(res.token)
      const userObj = {
        username: res.username || claims?.username || username,
        roles: res.roles || claims?.roles || [],
        email: res.email || claims?.email || null,
        clienteId: res.clienteId ?? res.customerId ?? claims?.clienteId ?? null,
      }
      setSessionExpired(false)
      setToken(res.token)
      setRefreshToken(res.refreshToken || '')
      setUsuario(userObj)
      return { success: true, user: userObj }
    }
    throw new Error('Respuesta de autenticación inválida del servidor')
  }

  const register = async ({ username, email, password }) => {
    const res = await registrarUsuario({ username, email, password })
    if (res?.token) {
      const claims = extractUserFromToken(res.token)
      const userObj = {
        username: res.username || claims?.username || username,
        roles: res.roles || claims?.roles || ['ROLE_CLIENTE'],
        email: res.email || claims?.email || email,
        clienteId: res.clienteId ?? res.customerId ?? claims?.clienteId ?? null,
      }
      setSessionExpired(false)
      setToken(res.token)
      setRefreshToken(res.refreshToken || '')
      setUsuario(userObj)
      return { success: true, authenticated: true, user: userObj, data: res }
    }
    return { success: true, authenticated: false, data: res }
  }

  const hasRole = (role) => {
    if (!usuario?.roles) return false
    const target = role.startsWith('ROLE_') ? role : `ROLE_${role}`
    return usuario.roles.includes(target) || usuario.roles.includes(role)
  }

  const isAdmin = hasRole('ROLE_ADMIN')
  const isVendedor = hasRole('ROLE_VENDEDOR')
  const isCliente = hasRole('ROLE_CLIENTE')
  const isAuthenticated = Boolean(token) && (Boolean(refreshToken) || !isTokenExpired(token))

  const value = {
    token,
    refreshToken,
    usuario,
    isAuthenticated,
    sessionExpired,
    clearSessionExpired,
    isAdmin,
    isVendedor,
    isCliente,
    hasRole,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider')
  }
  return context
}
