import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { makeJwt } from '../test/jwtHelper'
import NoAutorizado from './NoAutorizado'

function renderNoAutorizado(initialEntry = '/no-autorizado') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <NoAutorizado />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('NoAutorizado page', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('shows current user, role, attempted path, and link back home when authenticated', () => {
    const token = makeJwt({
      sub: 'cliente1',
      roles: ['ROLE_CLIENTE'],
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
    localStorage.setItem('token', token)
    localStorage.setItem(
      'usuario',
      JSON.stringify({ username: 'cliente1', roles: ['ROLE_CLIENTE'] })
    )

    renderNoAutorizado({ pathname: '/no-autorizado', state: { from: { pathname: '/admin' } } })

    expect(screen.getByRole('heading', { name: /No autorizado/i })).toBeInTheDocument()
    expect(screen.getByText(/\/admin/)).toBeInTheDocument()
    expect(screen.getByText('cliente1')).toBeInTheDocument()
    expect(screen.getByText('CLIENTE')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver al Inicio/i })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: /Iniciar Sesión/i })).not.toBeInTheDocument()
  })

  it('shows login action when unauthenticated', () => {
    renderNoAutorizado()

    expect(screen.getByRole('heading', { name: /No autorizado/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Iniciar Sesión/i })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: /Volver al Inicio/i })).toHaveAttribute('href', '/')
  })
})
