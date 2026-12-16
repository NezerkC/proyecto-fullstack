import { apiClient } from './apiClient'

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
 * Activar o desactivar cliente en Oracle (PATCH /admin/customers/{id}/status)
 */
export async function cambiarEstadoCliente(id, activo) {
  return apiClient(`/admin/customers/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ activo: Boolean(activo) }),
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
