import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { makeJwt } from '../test/jwtHelper'
import AdminPanel from './AdminPanel'

function renderAdmin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AdminPanel />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('AdminPanel data loading', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn()
    const token = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('shows an error and no products when the API fails', async () => {
    const user = userEvent.setup()
    globalThis.fetch.mockRejectedValue(new Error('API caída'))
    renderAdmin()

    await waitFor(() => {
      expect(screen.getByText(/No se pudo cargar: productos/i)).toBeInTheDocument()
    })
    await user.click(screen.getByRole('button', { name: /Productos/i }))
    expect(screen.getByText('No hay productos')).toBeInTheDocument()
    expect(screen.queryByText('GA001')).not.toBeInTheDocument()
  })

  it('shows "No hay productos" when the API returns an empty list', async () => {
    const user = userEvent.setup()
    globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => [] })
    renderAdmin()

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled())
    await user.click(await screen.findByRole('button', { name: /Productos/i }))
    expect(await screen.findByText('No hay productos')).toBeInTheDocument()
  })

  it('requires confirmation before deactivating a customer and calls PATCH status endpoint', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    const clientes = [
      {
        id: '1',
        rut: '15.482.913-4',
        firstName: 'Carlos',
        lastName: 'Valenzuela',
        email: 'c@correo.cl',
        phone: '+56911111111',
        commune: 'Viña del Mar',
        region: 'Valparaíso',
        activo: true,
      },
    ]

    globalThis.fetch.mockImplementation(async (url, opts) => {
      if (String(url).includes('/admin/customers/1/status') && opts?.method === 'PATCH') {
        clientes[0] = { ...clientes[0], activo: false }
        return { ok: true, status: 200, json: async () => clientes[0] }
      }
      if (String(url).includes('/admin/customers')) {
        return { ok: true, status: 200, json: async () => [...clientes] }
      }
      if (String(url).includes('/admin/dashboard/metrics')) {
        return { ok: true, status: 200, json: async () => ({ kpis: {}, desglosePorCategoria: [] }) }
      }
      return { ok: true, status: 200, json: async () => [] }
    })

    renderAdmin()
    await user.click(await screen.findByRole('button', { name: /Clientes Oracle/i }))
    expect(await screen.findByText('15.482.913-4')).toBeInTheDocument()
    expect(screen.getByText('ACTIVO')).toBeInTheDocument()

    // Cancelling confirm must NOT call PATCH
    confirmSpy.mockReturnValueOnce(false)
    await user.click(screen.getByRole('button', { name: 'Desactivar cliente 15.482.913-4' }))
    expect(
      globalThis.fetch.mock.calls.some(([, o]) => o?.method === 'PATCH')
    ).toBe(false)

    // Accepting confirm sends PATCH /status
    confirmSpy.mockReturnValueOnce(true)
    await user.click(screen.getByRole('button', { name: 'Desactivar cliente 15.482.913-4' }))

    await waitFor(() => {
      expect(screen.getByText('INACTIVO')).toBeInTheDocument()
    })
    const patchCall = globalThis.fetch.mock.calls.find(
      ([u, o]) => String(u).includes('/admin/customers/1/status') && o?.method === 'PATCH'
    )
    expect(patchCall).toBeTruthy()
    expect(JSON.parse(patchCall[1].body)).toEqual({ activo: false })
  })

  it('edits all product fields including especificaciones and disables RUT when editing customer', async () => {
    const user = userEvent.setup()
    const productos = [
      {
        codigo: 'G-FND-STRAT-01',
        nombre: 'Fender Stratocaster',
        categoria: 'Cuerdas',
        precio_clp: 849990,
        stock_disponible: 5,
        estado: 'ACTIVO',
        especificaciones: {
          marca: 'Fender',
          modelo: 'Player',
          imagen: 'GE001.jpg',
          descripcion: 'Guitarra clásica',
          cuerpo: 'Aliso',
        },
        tags: ['guitarra', 'fender'],
      },
    ]
    const clientes = [
      {
        id: '1',
        rut: '15.482.913-4',
        firstName: 'Carlos',
        lastName: 'Valenzuela',
        email: 'c@correo.cl',
        phone: '+56911111111',
        commune: 'Viña del Mar',
        region: 'Valparaíso',
        activo: true,
      },
    ]

    globalThis.fetch.mockImplementation(async (url, opts) => {
      if (String(url).includes('/admin/products/G-FND-STRAT-01') && opts?.method === 'PUT') {
        return { ok: true, status: 200, json: async () => productos[0] }
      }
      if (String(url).includes('/admin/products')) {
        return { ok: true, status: 200, json: async () => productos }
      }
      if (String(url).includes('/admin/customers')) {
        return { ok: true, status: 200, json: async () => clientes }
      }
      if (String(url).includes('/admin/dashboard/metrics')) {
        return { ok: true, status: 200, json: async () => ({ kpis: {}, desglosePorCategoria: [] }) }
      }
      return { ok: true, status: 200, json: async () => [] }
    })

    renderAdmin()
    await user.click(await screen.findByRole('button', { name: /Productos/i }))
    expect(await screen.findByText('G-FND-STRAT-01')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Editar/i }))
    expect(screen.getByLabelText(/Código/i)).toBeDisabled()
    expect(screen.getByLabelText('Marca')).toHaveValue('Fender')
    expect(screen.getByLabelText('Modelo')).toHaveValue('Player')
    expect(screen.getByLabelText(/Imagen/i)).toHaveValue('GE001.jpg')
    expect(screen.getByLabelText('Descripción')).toHaveValue('Guitarra clásica')
    expect(screen.getByLabelText(/Otras especificaciones/i)).toHaveValue('cuerpo: Aliso')

    await user.clear(screen.getByLabelText('Marca'))
    await user.type(screen.getByLabelText('Marca'), 'Fender Custom')
    await user.click(screen.getByRole('button', { name: /Guardar Cambios/i }))

    await waitFor(() => {
      const putCall = globalThis.fetch.mock.calls.find(
        ([u, o]) => String(u).includes('/admin/products/G-FND-STRAT-01') && o?.method === 'PUT'
      )
      expect(putCall).toBeTruthy()
      const payload = JSON.parse(putCall[1].body)
      expect(payload.especificaciones).toMatchObject({
        marca: 'Fender Custom',
        modelo: 'Player',
        imagen: 'GE001.jpg',
        descripcion: 'Guitarra clásica',
        cuerpo: 'Aliso',
      })
    })

    await user.click(screen.getByRole('button', { name: /Clientes Oracle/i }))
    await user.click(screen.getByRole('button', { name: 'Editar cliente 15.482.913-4' }))
    expect(screen.getByLabelText('RUT Chileno')).toBeDisabled()
    expect(screen.getByLabelText('Región')).toHaveValue('Valparaíso')
  })
})
