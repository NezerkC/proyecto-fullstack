import { apiClient } from './apiClient'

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
