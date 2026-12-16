import { Form, Spinner } from 'react-bootstrap'
import { CATEGORIAS_VALIDAS } from './constants'

function ReajusteTab({ reajusteForm, setReajusteForm, onSubmit, loading }) {
  return (
    <div className="reajuste-section">
      <header className="section-header mb-4">
        <h1 className="h3 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          Reajuste Masivo de Precios (Auditoría)
        </h1>
        <p className="text-muted small">
          Aplica un cambio porcentual a todos los precios de una categoría o del catálogo completo.
          Esta operación queda registrada con trazabilidad en auditoría.
        </p>
      </header>

      <div className="form-card mx-auto p-4 bg-white rounded border" style={{ maxWidth: '600px' }}>
        <Form onSubmit={onSubmit}>
          <Form.Group className="mb-3" controlId="reajPorcentaje">
            <Form.Label className="small fw-semibold">
              Porcentaje de Reajuste (%)
            </Form.Label>
            <Form.Control
              type="number"
              step="0.1"
              min="-50"
              max="100"
              value={reajusteForm.porcentaje}
              onChange={(e) =>
                setReajusteForm({
                  ...reajusteForm,
                  porcentaje: e.target.value,
                })
              }
              required
            />
            <Form.Text className="text-muted">
              Valores positivos aumentan (ej: 5.0), valores negativos descuentan (ej: -10.0, máx -50%).
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3" controlId="reajCategoria">
            <Form.Label className="small fw-semibold">
              Categoría Objetivo (Opcional)
            </Form.Label>
            <Form.Select
              value={reajusteForm.categoria}
              onChange={(e) =>
                setReajusteForm({ ...reajusteForm, categoria: e.target.value })
              }
            >
              <option value="">Todas las Categorías (Catálogo Completo)</option>
              {CATEGORIAS_VALIDAS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-4" controlId="reajMotivo">
            <Form.Label className="small fw-semibold">Motivo de Auditoría</Form.Label>
            <Form.Control
              type="text"
              value={reajusteForm.motivo}
              onChange={(e) =>
                setReajusteForm({ ...reajusteForm, motivo: e.target.value })
              }
              placeholder="Ej: Ajuste por inflación semestral"
              required
            />
          </Form.Group>

          <button
            type="submit"
            className="btn btn-primary w-100 fw-bold"
            disabled={loading}
          >
            {loading ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Aplicando Reajuste...
              </>
            ) : (
              '⚡ Aplicar Reajuste Masivo'
            )}
          </button>
        </Form>
      </div>
    </div>
  )
}

export default ReajusteTab
