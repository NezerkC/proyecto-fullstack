import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { makeJwt } from './test/jwtHelper'

describe('App routing & access guards', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline in unit test'))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('renders /registro route cleanly', () => {
    render(
      <MemoryRouter initialEntries={['/registro']}>
        <App />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: 'Crear Cuenta en Sonido Vivo' })).toBeInTheDocument()
  })

  it('renders /producto/:codigo route cleanly via offline fallback', async () => {
    render(
      <MemoryRouter initialEntries={['/producto/GA001']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Guitarra Acústica Folk' })).toBeInTheDocument()
    })
  })

  it('redirects /admin to /login with expired-session warning when stored JWT is expired', async () => {
    const expired = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) - 120,
    })
    localStorage.setItem('token', expired)
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Acceso a Sonido Vivo')).toBeInTheDocument()
    })
    expect(screen.getByText(/Tu sesión expiró/i)).toBeInTheDocument()
  })

  it('blocks ROLE_CLIENTE from accessing /admin and redirects to /no-autorizado', async () => {
    const clientToken = makeJwt({
      sub: 'usuario',
      roles: ['ROLE_CLIENTE'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', clientToken)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'usuario', roles: ['ROLE_CLIENTE'] })
    )

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /No autorizado/i })).toBeInTheDocument()
    })
    expect(screen.getByText(/\/admin/)).toBeInTheDocument()
    expect(screen.getByText(/Rol asignado:/i)).toHaveTextContent('CLIENTE')
  })

  it('blocks ROLE_VENDEDOR from accessing /admin and redirects to /no-autorizado', async () => {
    const vendorToken = makeJwt({
      sub: 'vendedor',
      roles: ['ROLE_VENDEDOR'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', vendorToken)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'vendedor', roles: ['ROLE_VENDEDOR'] })
    )

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /No autorizado/i })).toBeInTheDocument()
    })
    expect(screen.getByText(/Rol asignado:/i)).toHaveTextContent('VENDEDOR')
  })

  it('allows ROLE_VENDEDOR to access /vendedor', async () => {
    const vendorToken = makeJwt({
      sub: 'vendedor',
      roles: ['ROLE_VENDEDOR'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', vendorToken)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'vendedor', roles: ['ROLE_VENDEDOR'] })
    )

    render(
      <MemoryRouter initialEntries={['/vendedor']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Consulta de Productos y Boletas/i })
      ).toBeInTheDocument()
    })
  })

  it('allows ROLE_ADMIN to access /admin', async () => {
    const adminToken = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', adminToken)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] })
    )

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Productos/i })).toBeInTheDocument()
    })
    expect(document.querySelector('.admin-dashboard-page')).toBeInTheDocument()
  })

  it('redirects user back to /login when token refresh fails on a protected route', async () => {
    const expired = makeJwt({
      sub: 'admin',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) - 30,
    })
    localStorage.setItem('token', expired)
    localStorage.setItem('refreshToken', 'rt-expired')
    localStorage.setItem('usuario', JSON.stringify({ username: 'admin', roles: ['ROLE_ADMIN'] }))

    globalThis.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Refresh token has expired' }),
    })

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Acceso a Sonido Vivo')).toBeInTheDocument()
    })
    expect(screen.getByText(/Tu sesión expiró/i)).toBeInTheDocument()
  })
})
