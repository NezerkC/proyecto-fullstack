import { useState } from 'react'
import { Alert, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Login() {
  const {
    login,
    isAuthenticated,
    usuario,
    logout,
    sessionExpired,
    clearSessionExpired,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const registeredUsername = location.state?.registeredUsername || ''
  const [username, setUsername] = useState(registeredUsername)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [registroExitoso, setRegistroExitoso] = useState(Boolean(registeredUsername))

  const from = location.state?.from?.pathname || '/'

  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    clearSessionExpired()
    try {
      const res = await login(username, password)
      const roles = res.user?.roles || []

      // Redirigir según rol
      if (roles.includes('ROLE_ADMIN')) {
        navigate('/admin')
      } else if (roles.includes('ROLE_VENDEDOR')) {
        navigate('/vendedor')
      } else {
        navigate(from === '/login' ? '/' : from)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error de autenticación. Verifica las credenciales.')
    } finally {
      setLoading(false)
    }
  }

  if (isAuthenticated) {
    return (
      <div className="py-5 text-center">
        <Card className="border-0 shadow-sm mx-auto p-4" style={{ maxWidth: '500px' }}>
          <div style={{ fontSize: '3rem' }}>👤</div>
          <h4 className="fw-bold mt-2">Sesión Activa</h4>
          <p className="text-muted">
            Has iniciado sesión como <strong>{usuario?.username}</strong> ({usuario?.roles?.join(', ')})
          </p>
          <div className="d-flex justify-content-center gap-2 mt-3">
            <Button variant="primary" onClick={() => navigate('/')}>
              Ir a la Tienda
            </Button>
            <Button variant="outline-danger" onClick={() => logout()}>
              Cerrar Sesión
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="login-page py-5">
      <Row className="justify-content-center">
        <Col xs={12} sm={10} md={8} lg={5}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-4 p-md-5">
              <div className="text-center mb-4">
                <img
                  src="/assets/img/logo.svg"
                  alt="Sonido Vivo"
                  height="45"
                  className="mb-3"
                />
                <h2 className="h4 fw-bold">Acceso a Sonido Vivo</h2>
                <p className="text-muted small">
                  Ingresa con tu usuario y contraseña.
                </p>
              </div>

              {sessionExpired && (
                <Alert variant="warning" dismissible onClose={clearSessionExpired}>
                  Tu sesión expiró o dejó de ser válida. Por favor inicia sesión nuevamente.
                </Alert>
              )}

              {registroExitoso && (
                <Alert
                  variant="success"
                  dismissible
                  onClose={() => setRegistroExitoso(false)}
                >
                  Cuenta registrada correctamente. Inicia sesión con tus credenciales.
                </Alert>
              )}

              {errorMsg && (
                <Alert variant="danger" dismissible onClose={() => setErrorMsg('')}>
                  {errorMsg}
                </Alert>
              )}

              <Form onSubmit={handleLoginSubmit}>
                <Form.Group className="mb-3" controlId="loginUsername">
                  <Form.Label className="small fw-semibold">Usuario</Form.Label>
                  <Form.Control
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="Ingresa tu usuario"
                    autoComplete="username"
                  />
                </Form.Group>

                <Form.Group className="mb-4" controlId="loginPassword">
                  <Form.Label className="small fw-semibold">Contraseña</Form.Label>
                  <Form.Control
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Ingresa tu contraseña"
                    autoComplete="current-password"
                  />
                </Form.Group>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-100 py-2 fw-semibold"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Validando con Spring Boot...
                    </>
                  ) : (
                    'Iniciar Sesión'
                  )}
                </Button>
              </Form>

              <div className="text-center mt-4 pt-3 border-top small">
                <span className="text-muted">¿No tienes cuenta? </span>
                <Link to="/registro" className="fw-semibold text-decoration-underline">
                  Regístrate aquí
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Login
