import { Badge, Card } from 'react-bootstrap'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function formatearRol(rol) {
  return String(rol || '').replace(/^ROLE_/i, '')
}

function NoAutorizado() {
  const { isAuthenticated, usuario } = useAuth()
  const location = useLocation()
  const rutaIntentada = location.state?.from?.pathname

  return (
    <div className="no-autorizado-page py-5">
      <Card className="border-0 shadow-sm mx-auto text-center p-4" style={{ maxWidth: '540px' }}>
        <Card.Body>
          <div className="mb-3" style={{ fontSize: '3rem' }} aria-hidden="true">
            🔒
          </div>
          <Badge bg="danger" className="mb-2 px-3 py-2">
            Acceso restringido · 403
          </Badge>
          <h1 className="h3 fw-bold mt-2 mb-3">No autorizado</h1>
          <p className="text-muted mb-3">
            No tienes permisos suficientes para acceder a{' '}
            {rutaIntentada ? <code>{rutaIntentada}</code> : 'esta sección'}.
          </p>

          {isAuthenticated ? (
            <div className="bg-light rounded p-3 mb-4 small">
              <div>
                Sesión actual: <strong>{usuario?.username || 'Usuario'}</strong>
              </div>
              <div className="mt-1 text-muted">
                Rol asignado:{' '}
                <strong>
                  {usuario?.roles?.length
                    ? usuario.roles.map(formatearRol).join(', ')
                    : 'Sin rol'}
                </strong>
              </div>
            </div>
          ) : (
            <p className="text-muted small mb-4">
              Inicia sesión con una cuenta autorizada para continuar.
            </p>
          )}

          <div className="d-flex justify-content-center gap-2 flex-wrap">
            <Link to="/" className="btn btn-primary">
              Volver al Inicio
            </Link>
            <Link to="/productos" className="btn btn-outline-secondary">
              Ver Catálogo
            </Link>
            {!isAuthenticated && (
              <Link to="/login" className="btn btn-outline-primary">
                Iniciar Sesión
              </Link>
            )}
          </div>
        </Card.Body>
      </Card>
    </div>
  )
}

export default NoAutorizado
