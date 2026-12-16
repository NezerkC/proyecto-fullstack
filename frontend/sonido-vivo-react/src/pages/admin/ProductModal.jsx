import { Alert, Col, Form, Modal, Row } from 'react-bootstrap'
import { CATEGORIAS_VALIDAS } from './constants'

function ProductModal({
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
            {isEditing ? `Editar Producto: ${form.codigo}` : 'Nuevo Producto'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 small mb-3">
              {error}
            </Alert>
          )}
          <Form.Group className="mb-3" controlId="prodCodigo">
            <Form.Label className="small fw-semibold">
              Código (Patrón: <code>^[A-Z]{'{1,4}'}-[A-Z0-9]{'{2,5}'}-[A-Z0-9]{'{2,10}'}-[0-9]{'{2}'}$</code>)
            </Form.Label>
            <Form.Control
              type="text"
              placeholder="Ej: G-FND-STRAT-01"
              value={form.codigo}
              onChange={(e) => {
                clearError()
                setForm({ ...form, codigo: e.target.value })
              }}
              disabled={isEditing}
              readOnly={isEditing}
              required
            />
            <Form.Text className="text-muted">
              {isEditing
                ? 'El código SKU identifica al producto y no se modifica al editar.'
                : <>Ejemplo válido: <code>G-FND-STRAT-01</code> o <code>A-SHU-SM58-01</code></>}
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3" controlId="prodNombre">
            <Form.Label className="small fw-semibold">Nombre del Instrumento / Equipo</Form.Label>
            <Form.Control
              type="text"
              placeholder="Fender Stratocaster American Professional"
              value={form.nombre}
              onChange={(e) => {
                clearError()
                setForm({ ...form, nombre: e.target.value })
              }}
              required
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="prodCategoria">
            <Form.Label className="small fw-semibold">Categoría Oficial</Form.Label>
            <Form.Select
              value={form.categoria}
              onChange={(e) => {
                clearError()
                setForm({ ...form, categoria: e.target.value })
              }}
            >
              {CATEGORIAS_VALIDAS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Row className="g-2 mb-3">
            <Col xs={6}>
              <Form.Group controlId="prodPrecio">
                <Form.Label className="small fw-semibold">Precio CLP</Form.Label>
                <Form.Control
                  type="number"
                  min="1000"
                  placeholder="150000"
                  value={form.precioClp}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, precioClp: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="prodStock">
                <Form.Label className="small fw-semibold">Stock Disponible</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  placeholder="10"
                  value={form.stockDisponible}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, stockDisponible: e.target.value })
                  }}
                  required
                />
              </Form.Group>
            </Col>
          </Row>

          <Row className="g-2 mb-3">
            <Col xs={6}>
              <Form.Group controlId="prodMarca">
                <Form.Label className="small fw-semibold">Marca</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Fender"
                  value={form.marca}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, marca: e.target.value })
                  }}
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="prodModelo">
                <Form.Label className="small fw-semibold">Modelo</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Player Stratocaster"
                  value={form.modelo}
                  onChange={(e) => {
                    clearError()
                    setForm({ ...form, modelo: e.target.value })
                  }}
                />
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="prodImagen">
            <Form.Label className="small fw-semibold">Imagen (archivo o URL)</Form.Label>
            <Form.Control
              type="text"
              placeholder="GA001.jpg o https://..."
              value={form.imagen}
              onChange={(e) => {
                clearError()
                setForm({ ...form, imagen: e.target.value })
              }}
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="prodDescripcion">
            <Form.Label className="small fw-semibold">Descripción</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              placeholder="Características destacadas del instrumento o equipo..."
              value={form.descripcion}
              onChange={(e) => {
                clearError()
                setForm({ ...form, descripcion: e.target.value })
              }}
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="prodEspecificacionesExtra">
            <Form.Label className="small fw-semibold">
              Otras especificaciones técnicas (<code>clave: valor</code> por línea)
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              placeholder={'tipo: Guitarra eléctrica\ncuerpo: Aliso'}
              value={form.especificacionesExtra}
              onChange={(e) => {
                clearError()
                setForm({ ...form, especificacionesExtra: e.target.value })
              }}
            />
          </Form.Group>

          <Form.Group className="mb-3" controlId="prodTags">
            <Form.Label className="small fw-semibold">Tags (separados por coma)</Form.Label>
            <Form.Control
              type="text"
              placeholder="guitarra, electrica, fender, profesional"
              value={form.tags}
              onChange={(e) => {
                clearError()
                setForm({ ...form, tags: e.target.value })
              }}
            />
          </Form.Group>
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
            {isEditing ? 'Guardar Cambios' : 'Crear Producto'}
          </button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ProductModal
