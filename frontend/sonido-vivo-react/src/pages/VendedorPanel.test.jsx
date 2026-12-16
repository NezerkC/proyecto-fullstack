import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { iniciarSesionComo, mockApi } from '../test/session'
import VendedorPanel from './VendedorPanel'

const PRODUCTOS = {
  content: [
    {
      codigo: 'G-FND-STRAT-01',
      nombre: 'Fender Stratocaster',
      categoria: 'Cuerdas',
      precioClp: 849990,
      stockDisponible: 4,
      estado: 'ACTIVO',
    },
  ],
}

const BOLETAS = [
  {
    id: 1001,
    receiptNumber: 5001,
    reference: 'BOL-5001',
    issuedAt: '2026-11-30T10:15:00',
    status: 'PENDIENTE',
    customerId: '1',
    customerRut: '15.482.913-4',
    customerName: 'Carlos Valenzuela Pinto',
    subtotalClp: 849990,
    discountClp: 0,
    totalClp: 849990,
  },
]

function renderPanel() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <VendedorPanel />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('VendedorPanel por rol', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('ROLE_VENDEDOR only sees products and receipts, with no write actions', async () => {
    iniciarSesionComo('VENDEDOR')
    const llamadas = mockApi({
      'GET /admin/products': PRODUCTOS,
      'GET /boletas': BOLETAS,
    })

    renderPanel()

    expect(await screen.findByText('Fender Stratocaster')).toBeInTheDocument()
    expect(screen.getByText('Solo lectura')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver detalle de Fender Stratocaster' })).toHaveAttribute(
      'href',
      '/producto/G-FND-STRAT-01'
    )

    expect(screen.queryByRole('button', { name: /Ajustar Stock/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nueva Venta POS/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Clientes Oracle/ })).not.toBeInTheDocument()
    expect(llamadas.some((c) => c.ruta.startsWith('/admin/customers'))).toBe(false)

    await userEvent.setup().click(screen.getByRole('button', { name: /Boletas y Órdenes/ }))
    expect(await screen.findByText('BOL-5001')).toBeInTheDocument()
  })

  it('ROLE_ADMIN keeps the POS, stock and customer actions', async () => {
    iniciarSesionComo('ADMIN')
    mockApi({
      'GET /admin/products': PRODUCTOS,
      'GET /admin/customers': [],
      'GET /boletas': BOLETAS,
    })

    renderPanel()

    expect(await screen.findByRole('button', { name: /Nueva Venta POS/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Clientes Oracle/ })).toBeInTheDocument()
    expect(screen.queryByText(/Cliente Mostrador General/i)).not.toBeInTheDocument()
    expect(screen.getByText(/Sin clientes disponibles en Oracle/i)).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: /Inventario & Stock/ }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Ajustar Stock/ })).toBeInTheDocument()
    })
  })

  it('excludes inactive customers from POS select and lets admin specify region on customer creation', async () => {
    const user = userEvent.setup()
    iniciarSesionComo('ADMIN')
    mockApi({
      'GET /admin/products': PRODUCTOS,
      'GET /admin/customers': [
        { id: '1', rut: '15.482.913-4', fullName: 'Carlos Activo', commune: 'Viña', region: 'Valparaíso', activo: true },
        { id: '2', rut: '18.324.571-K', fullName: 'Valentina Inactiva', commune: 'Valparaíso', region: 'Valparaíso', activo: false },
      ],
      'GET /boletas': BOLETAS,
    })

    renderPanel()

    const posSelect = await screen.findByLabelText('Cliente')
    await waitFor(() => {
      expect(posSelect).toHaveValue('1')
    })
    expect(screen.queryByText(/Valentina Inactiva/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Clientes Oracle/ }))
    await user.click(screen.getByRole('button', { name: /\+ Nuevo Cliente/ }))
    expect(screen.getByLabelText('Región')).toHaveValue('Valparaíso')
  })
})
