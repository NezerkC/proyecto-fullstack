import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import Home from './Home'

function renderHome() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <Home />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Home page', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('shows a visible offline notice when the API fails and local products are used', async () => {
    globalThis.fetch.mockRejectedValue(new Error('API caída'))
    renderHome()
    await waitFor(() => {
      expect(screen.getByText(/Modo Offline \(Catálogo Local\)/i)).toBeInTheDocument()
    })
  })

  it('shows no offline notice when the API answers', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ content: [] }),
    })
    renderHome()
    await waitFor(() => {
      expect(screen.getByText(/No hay productos para mostrar/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/Modo Offline/i)).not.toBeInTheDocument()
  })
})
