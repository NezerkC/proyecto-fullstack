import { Alert, Form, Modal } from 'react-bootstrap'
import { MOTIVOS_AJUSTE } from './constants'

function StockModal({
  show,
  onClose,
  onSubmit,
  error,
  clearError,
  adjustment,
  setAdjustment,
  loading,
}) {
  return (
    <Modal show={show} onHide={onClose}>
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title className="h5" style={{ fontFamily: 'var(--font-heading)' }}>
            Ajuste Atómico de Stock ($inc)
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="py-2 small">
              {error}
            </Alert>
          )}
          <Form.Group className="mb-3" controlId="admStockDelta">
            <Form.Label className="small fw-semibold">Variación de Stock ({adjustment.codigo})</Form.Label>
            <Form.Control
              type="number"
              step="1"
              placeholder="Ej: 5 o -2"
              value={adjustment.delta}
              onChange={(e) => {
                clearError()
                setAdjustment({
                  ...adjustment,
                  delta: e.target.value,
                })
              }}
              required
            />
            <Form.Text className="text-muted">
              Entero distinto de 0 (positivo para ingreso, negativo para salida o merma).
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3" controlId="admStockMotivo">
            <Form.Label className="small fw-semibold">Motivo de Auditoría</Form.Label>
            <Form.Select
              value={adjustment.motivo}
              onChange={(e) =>
                setAdjustment({
                  ...adjustment,
                  motivo: e.target.value,
                })
              }
            >
              {MOTIVOS_AJUSTE.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Form.Select>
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
            Aplicar Ajuste
          </button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StockModal
