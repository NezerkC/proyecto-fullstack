import { Badge } from 'react-bootstrap'

function ClientesTab({
  clientes,
  onOpenCreateCliente,
  onOpenEditCliente,
  onToggleClienteActivo,
}) {
  return (
    <div className="clientes-section">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h1 className="h3 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Gestión de Clientes Oracle DB ({clientes.length})
          </h1>
          <p className="text-muted small mb-0">
            Sincronización directa con tabla relacional Oracle <code>SONIDO_VIVO.CLIENTE</code>.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenCreateCliente}
        >
          + Nuevo Cliente
        </button>
      </div>

      <div className="data-table-wrapper" tabIndex={0} role="region" aria-label="Tabla de clientes Oracle">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>RUT</th>
              <th>Nombre Completo</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Comuna / Región</th>
              <th className="text-center">Estado</th>
              <th className="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((c) => {
              const activo = c.activo !== false
              return (
                <tr key={c.id} className={activo ? '' : 'table-secondary text-muted'}>
                  <td>
                    <code>{c.id}</code>
                  </td>
                  <td className="fw-bold text-nowrap tabular-nums">{c.rut}</td>
                  <td>{c.fullName || `${c.firstName} ${c.lastName}`}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>
                    {c.commune}, {c.region}
                  </td>
                  <td className="text-center">
                    <Badge bg={activo ? 'success' : 'secondary'}>
                      {activo ? 'ACTIVO' : 'INACTIVO'}
                    </Badge>
                  </td>
                  <td className="text-center text-nowrap">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm py-1 px-2 me-1"
                      onClick={() => onOpenEditCliente(c)}
                      title="Editar cliente"
                      aria-label={`Editar cliente ${c.rut}`}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm py-1 px-2 ${activo ? 'btn-outline-danger' : 'btn-outline-primary'}`}
                      onClick={() => onToggleClienteActivo(c)}
                      aria-label={`${activo ? 'Desactivar' : 'Activar'} cliente ${c.rut}`}
                    >
                      {activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              )
            })}
            {clientes.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-4 text-muted">
                  No hay clientes registrados en Oracle.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ClientesTab
