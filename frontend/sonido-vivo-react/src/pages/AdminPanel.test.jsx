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
})
