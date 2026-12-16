import { Alert, Col, Form, Modal, Row } from 'react-bootstrap'

function ClienteModal({
  show,
  onClose,
  onSubmit,
  isEditing,
  error,
  clearError,
  form,
  setForm,
  loading,
}) {
  return (
    <Modal show={show} onHide={onClose}>
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title className="h5" style={{ fontFamily: 'var(--font-heading)' }}>
            {isEditing ? `Editar Cliente: ${form.rut}` : 'Nuevo Cliente Oracle'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 small mb-3">
              {error}
            </Alert>
          )}
          <Row className="g-2">
            <Col xs={12}>
              <Form.Group controlId="admClRut" className="mb-2">
                <Form.Label className="small fw-semibold">RUT Chileno</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="12.345.678-9"
                  value={form.rut}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, rut: e.target.value })
                  }}
                  disabled={isEditing}
                  readOnly={isEditing}
                  required
                />
                {isEditing && (
                  <Form.Text className="text-muted">
                    El RUT identifica al cliente y no se modifica al editar.
                  </Form.Text>
                )}
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="admClNombres" className="mb-2">
                <Form.Label className="small fw-semibold">Nombres</Form.Label>
                <Form.Control
                  type="text"
                  value={form.firstName}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, firstName: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="admClApellidos" className="mb-2">
                <Form.Label className="small fw-semibold">Apellidos</Form.Label>
                <Form.Control
                  type="text"
                  value={form.lastName}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, lastName: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Group controlId="admClEmail" className="mb-2">
                <Form.Label className="small fw-semibold">Email</Form.Label>
                <Form.Control
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, email: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="admClFono" className="mb-2">
                <Form.Label className="small fw-semibold">Teléfono</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="+56912345678"
                  value={form.phone}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, phone: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="admClComuna" className="mb-2">
                <Form.Label className="small fw-semibold">Comuna</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Viña del Mar"
                  value={form.commune}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, commune: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Group controlId="admClRegion" className="mb-2">
                <Form.Label className="small fw-semibold">Región</Form.Label>
                <Form.Control
                  type="text"
                  value={form.region}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, region: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {isEditing ? 'Actualizar Cliente' : 'Guardar en Oracle'}
          </button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ClienteModal
