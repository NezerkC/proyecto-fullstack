import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { useAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => useAuthMock(),
}))

import Login from './Login'

describe('Login page', () => {
  const loginMock = vi.fn()
  const clearSessionExpiredMock = vi.fn()

  beforeEach(() => {
    loginMock.mockReset()
    clearSessionExpiredMock.mockReset()
    useAuthMock.mockReturnValue({
      login: loginMock,
      isAuthenticated: false,
      usuario: null,
      logout: vi.fn(),
      sessionExpired: false,
      clearSessionExpired: clearSessionExpiredMock,
    })
  })

  it('starts with empty username and password and renders no quick-login credentials', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByLabelText(/usuario/i)).toHaveValue('')
    expect(screen.getByLabelText(/contraseña/i)).toHaveValue('')
    expect(screen.queryByText(/accesos rápidos/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/admin123/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/vendedor123/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/usuario123/i)).not.toBeInTheDocument()
  })

  it('submits typed credentials and redirects admin to /admin', async () => {
    const user = userEvent.setup()
    loginMock.mockResolvedValue({
      success: true,
      user: { username: 'admin', roles: ['ROLE_ADMIN'] },
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<div>Panel Admin</div>} />
        </Routes>
      </MemoryRouter>
    )

    await user.type(screen.getByLabelText(/usuario/i), 'admin')
    await user.type(screen.getByLabelText(/contraseña/i), 'MiClaveSegura!')
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('admin', 'MiClaveSegura!')
      expect(screen.getByText('Panel Admin')).toBeInTheDocument()
    })
  })
})
