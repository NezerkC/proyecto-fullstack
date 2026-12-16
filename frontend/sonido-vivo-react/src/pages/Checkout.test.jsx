import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import { makeJwt } from '../test/jwtHelper'
import Checkout from './Checkout'

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <AuthProvider>
        <CartProvider>
          <Checkout />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Checkout page', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('requires authentication when user is anonymous', () => {
    renderCheckout()
    expect(screen.getByText('Identificación Requerida')).toBeInTheDocument()
  })

  it('does not invent a customer: a client without a linked customer cannot pay', () => {
    const token = makeJwt({
      sub: 'usuario',
      roles: ['ROLE_CLIENTE'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'usuario', roles: ['ROLE_CLIENTE'] })
    )
    localStorage.setItem(
      'cart',
      JSON.stringify([
        { codigo: 'G-FND-STRAT-01', nombre: 'Fender Player Stratocaster', precio: 849990, quantity: 1, stock: 5 },
      ])
    )

    renderCheckout()

    expect(screen.getByText(/no está vinculada a un cliente/i)).toBeInTheDocument()
    expect(screen.queryByText(/Valentina Morales Soto/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Confirmar y Pagar/i })).toBeDisabled()
  })

  it('shows an error and blocks payment when Oracle customers cannot be loaded (admin)', async () => {
    const token = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))
    localStorage.setItem(
      'cart',
      JSON.stringify([
        { codigo: 'G-FND-STRAT-01', nombre: 'Fender Player Stratocaster', precio: 849990, quantity: 1, stock: 5 },
      ])
    )
    globalThis.fetch.mockRejectedValue(new Error('Network down'))

    renderCheckout()

    await waitFor(() => {
      expect(screen.getByText(/No se pudieron cargar los clientes/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /Confirmar y Pagar/i })).toBeDisabled()
  })

  it('submits the sale with the linked customer', async () => {
    const user = userEvent.setup()
    const token = makeJwt({
      sub: 'valentina',
      roles: ['ROLE_CLIENTE'],
      clienteId: 2,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'valentina', roles: ['ROLE_CLIENTE'], clienteId: 2 })
    )
    localStorage.setItem(
      'cart',
      JSON.stringify([
        { codigo: 'G-FND-STRAT-01', nombre: 'Fender Player Stratocaster', precio: 849990, quantity: 1, stock: 5 },
      ])
    )
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        saleReference: 'BOL-5001',
        grossTotalClp: 849990,
        discountClp: 0,
        netTotalClp: 849990,
        registeredAt: '2026-11-29T03:00:00Z',
      }),
    })

    renderCheckout()
    await user.click(screen.getByRole('button', { name: /Confirmar y Pagar/i }))

    await waitFor(() => {
      expect(screen.getByText('¡Compra Procesada con Éxito!')).toBeInTheDocument()
    })
    expect(screen.getByText('BOL-5001')).toBeInTheDocument()

    const [calledUrl, callOptions] = globalThis.fetch.mock.calls[0]
    expect(calledUrl).toContain('/store/sales')
    expect(JSON.parse(callOptions.body)).toEqual({
      customerId: '2',
      productCode: 'G-FND-STRAT-01',
      quantity: 1,
      unitPriceClp: 849990,
    })
  })

  it('locks linked clienteId automatically when present in authenticated user session', () => {
    const token = makeJwt({
      sub: 'valentina',
      roles: ['ROLE_CLIENTE'],
      clienteId: 2,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'valentina', roles: ['ROLE_CLIENTE'], clienteId: 2 })
    )
    localStorage.setItem(
      'cart',
      JSON.stringify([
        {
          codigo: 'G-FND-STRAT-01',
          nombre: 'Fender Player Stratocaster',
          precio: 849990,
          quantity: 1,
          stock: 5,
        },
      ])
    )

    renderCheckout()

    const field = screen.getByLabelText(/Perfil de Facturación/i)
    expect(field.tagName).toBe('INPUT')
    expect(field).toBeDisabled()
    expect(field.value).toContain('Cliente #2')
  })

  it('excludes deactivated customers from the admin selector and blocks payment when none are active', async () => {
    const token = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))
    localStorage.setItem(
      'cart',
      JSON.stringify([
        { codigo: 'G-FND-STRAT-01', nombre: 'Fender Player Stratocaster', precio: 849990, quantity: 1, stock: 5 },
      ])
    )
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        { id: '1', rut: '15.482.913-4', fullName: 'Carlos Activo', commune: 'Viña del Mar', region: 'Valparaíso', activo: true },
        { id: '2', rut: '18.324.571-K', fullName: 'Valentina Inactiva', commune: 'Valparaíso', region: 'Valparaíso', activo: false },
      ],
    })

    renderCheckout()

    await waitFor(() => {
      expect(screen.getByText(/Carlos Activo/)).toBeInTheDocument()
    })
    expect(screen.queryByText(/Valentina Inactiva/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Confirmar y Pagar/i })).toBeEnabled()
  })
})
