import {
  BASE_URL,
  apiClient,
  guardarSesionEnStorage,
  limpiarSesionEnStorage,
} from './apiClient'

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
