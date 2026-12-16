import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap'
import { formatearPrecioCLP } from '../../data/productos'

function LiquidacionesTab({
  processDate,
  setProcessDate,
  liquidationResult,
  liquidationLoading,
  liquidationError,
  setLiquidationError,
  onEjecutarLiquidacion,
  discountCustomerId,
  setDiscountCustomerId,
  discountGrossClp,
  setDiscountGrossClp,
  discountPreview,
  discountLoading,
  discountError,
  setDiscountError,
  onCalcularDescuento,
}) {
  return (
    <div className="liquidaciones-section">
      <header className="section-header mb-4">
        <h1 className="h3 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Liquidaciones Oracle (PL/SQL)
        </h1>
        <p className="text-muted small">
          Ejecución del procedimiento almacenado <code>PKG_SONIDO_VIVO.SP_LIQUIDAR_CLIENTES</code> y
          simulación de descuentos por cliente.
        </p>
      </header>

      {liquidationError && (
        <Alert variant="danger" dismissible onClose={() => setLiquidationError('')} className="mb-4">
          {liquidationError}
        </Alert>
      )}

      <Row className="g-4 mb-4">
        {/* Formulario de Liquidación */}
        <Col xs={12} lg={6}>
          <div className="p-4 bg-white rounded border h-100 shadow-sm">
            <h4 className="h5 fw-bold mb-3">1. Ejecutar Proceso de Liquidación</h4>
            <p className="text-muted small mb-3">
              Liquida las operaciones de clientes en Oracle DB para la fecha indicada (o el día de hoy si no se especifica).
            </p>
            <Form onSubmit={onEjecutarLiquidacion}>
              <Form.Group className="mb-3" controlId="admLiqProcessDate">
                <Form.Label className="small fw-semibold">Fecha de Proceso</Form.Label>
                <Form.Control
                  type="date"
                  value={processDate}
                  onChange={(e) => setProcessDate(e.target.value)}
                  required
                />
                <Form.Text className="text-muted">
                  Formato YYYY-MM-DD. Ejecuta <code>PKG_SONIDO_VIVO.SP_LIQUIDAR_CLIENTES</code>.
                </Form.Text>
              </Form.Group>

              <button
                type="submit"
                className="btn btn-primary w-100 fw-bold"
                disabled={liquidationLoading}
              >
                {liquidationLoading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Ejecutando en Oracle...
                  </>
                ) : (
                  '⚖️ Ejecutar Liquidación Oracle'
                )}
              </button>
            </Form>

            {liquidationResult && (
              <div className="mt-4 p-3 bg-light rounded border">
                <h5 className="h6 fw-bold mb-2 text-success">✓ Resultado de Liquidación</h5>
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-1">
                    <strong>Fecha de Proceso:</strong>{' '}
                    <span className="tabular-nums">{liquidationResult.processDate}</span>
                  </li>
                  <li className="mb-1">
                    <strong>Clientes Procesados:</strong>{' '}
                    <span className="badge badge-ok tabular-nums">{liquidationResult.processedCustomers}</span>
                  </li>
                  <li className="mb-1">
                    <strong>Total Liquidado:</strong>{' '}
                    <span className="fw-bold text-primary tabular-nums">
                      {formatearPrecioCLP(liquidationResult.totalLiquidatedClp)}
                    </span>
                  </li>
                  <li>
                    <strong>Mensaje / Estado:</strong>{' '}
                    <code>{liquidationResult.statusMessage}</code>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </Col>

        {/* Previsualización de Descuento */}
        <Col xs={12} lg={6}>
          <div className="p-4 bg-white rounded border h-100 shadow-sm">
            <h4 className="h5 fw-bold mb-3">2. Previsualizar Descuento Estimado</h4>
            <p className="text-muted small mb-3">
              Calcula el descuento aplicable a un cliente para un monto bruto según las reglas PL/SQL (<code>FN_CALCULAR_DESCUENTO</code>).
            </p>
            {discountError && (
              <Alert variant="danger" dismissible onClose={() => setDiscountError('')} className="py-2 small">
                {discountError}
              </Alert>
            )}
            <Form onSubmit={onCalcularDescuento}>
              <Form.Group className="mb-3" controlId="admDiscCustomerId">
                <Form.Label className="small fw-semibold">ID Cliente Oracle</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Ej: 1"
                  value={discountCustomerId}
                  onChange={(e) => {
                    setDiscountError('')
                    setDiscountCustomerId(e.target.value)
                  }}
                  required
                />
                <Form.Text className="text-muted">
                  ID numérico del cliente en Oracle DB.
                </Form.Text>
              </Form.Group>

              <Form.Group className="mb-3" controlId="admDiscGrossAmount">
                <Form.Label className="small fw-semibold">Monto Bruto CLP</Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  step="1"
                  value={discountGrossClp}
                  onChange={(e) => {
                    setDiscountError('')
                    setDiscountGrossClp(e.target.value)
                  }}
                  required
                />
              </Form.Group>

              <button
                type="submit"
                className="btn btn-secondary w-100 fw-bold"
                disabled={discountLoading}
              >
                {discountLoading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Consultando PL/SQL...
                  </>
                ) : (
                  '🔍 Calcular Descuento'
                )}
              </button>
            </Form>

            {discountPreview && (
              <div className="mt-4 p-3 bg-light rounded border">
                <h5 className="h6 fw-bold mb-2 text-primary">Detalle de Simulación</h5>
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-1">
                    <strong>Cliente ID:</strong> {discountPreview.customerId}
                  </li>
                  <li className="mb-1">
                    <strong>Monto Bruto:</strong>{' '}
                    <span className="tabular-nums">{formatearPrecioCLP(discountPreview.grossAmountClp)}</span>
                  </li>
                  <li className="mb-1">
                    <strong>Descuento Aplicado:</strong>{' '}
                    <span className="fw-bold text-success tabular-nums">
                      -{formatearPrecioCLP(discountPreview.discountClp)}
                    </span>
                  </li>
                  <li>
                    <strong>Total Neto Estimado:</strong>{' '}
                    <span className="fw-bold text-dark tabular-nums">
                      {formatearPrecioCLP(discountPreview.netAmountClp)}
                    </span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </Col>
      </Row>
    </div>
  )
}

export default LiquidacionesTab
