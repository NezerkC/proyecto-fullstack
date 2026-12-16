import { apiClient } from './apiClient'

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
