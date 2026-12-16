import { formatearPrecioCLP } from '../../data/productos'

function KpisTab({
  productos,
  productosCriticos,
  totalStockUnidades,
  valorTotalInventario,
  categoriasActivasCount,
  metrics,
  clientes,
  exporting,
  onExportMetrics,
  onReponerStock,
}) {
  return (
    <div className="kpis-section">
      <header className="section-header mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h1 className="h3 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Resumen Operativo del Negocio
          </h1>
          <p className="text-muted small mb-0">
            Supervisión en vivo de stock, catálogo comercial y usuarios registrados en MongoDB y Oracle.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={exporting}
            onClick={() => onExportMetrics('csv')}
          >
            📥 Exportar CSV
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={exporting}
            onClick={() => onExportMetrics('pdf')}
          >
            📄 Exportar PDF
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={exporting}
            onClick={() => onExportMetrics('json')}
          >
            📋 Exportar JSON
          </button>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon">🎸</div>
          <div className="stat-info">
            <span className="small text-muted text-uppercase fw-bold">Instrumentos</span>
            <div className="stat-number tabular-nums">{productos.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⚠️</div>
          <div className="stat-info">
            <span className="small text-muted text-uppercase fw-bold">Stock Crítico (&lt; 5)</span>
            <div className="stat-number tabular-nums" style={{ color: 'var(--color-danger)' }}>
              {productosCriticos.length}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <span className="small text-muted text-uppercase fw-bold">Unidades Totales</span>
            <div className="stat-number tabular-nums">{totalStockUnidades}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <span className="small text-muted text-uppercase fw-bold">Clientes Oracle</span>
            <div className="stat-number tabular-nums">{clientes.length}</div>
          </div>
        </div>
      </div>

      {/* Valoración de Inventario */}
      <div className="admin-valuation-card mb-4">
        <div>
          <h3 className="h5 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Valor Total de Bodega (CLP):
          </h3>
          <p className="text-muted small mb-0">
            Suma del costo comercial multiplicado por el stock disponible en bodega central.
          </p>
        </div>
        <div
          className="admin-valuation-amount tabular-nums fs-2 fw-bold"
          style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-heading)' }}
        >
          {formatearPrecioCLP(valorTotalInventario)}
        </div>
      </div>

      {/* Desglose por Categoría */}
      {Array.isArray(metrics?.desglosePorCategoria) && metrics.desglosePorCategoria.length > 0 ? (
        <section className="mb-4" aria-label="Desglose por categoría">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 mb-0" style={{ fontFamily: 'var(--font-heading)' }}>
              Desglose por Categoría (Aggregation Pipeline)
            </h2>
            <span className="badge badge-category">
              {categoriasActivasCount} categorías activas
            </span>
          </div>
          <div className="data-table-wrapper" tabIndex={0} role="region" aria-label="Tabla de categorías">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th className="text-center">Unidades</th>
                  <th className="text-end">Precio Promedio</th>
                  <th className="text-end">Valor Inventario</th>
                </tr>
              </thead>
              <tbody>
                {metrics.desglosePorCategoria.map((item) => (
                  <tr key={item.categoria}>
                    <td className="fw-semibold">
                      <span className="badge badge-category">{item.categoria}</span>
                    </td>
                    <td className="text-center tabular-nums">{item.total_unidades}</td>
                    <td className="text-end tabular-nums">
                      {formatearPrecioCLP(Math.round(item.precio_promedio || 0))}
                    </td>
                    <td
                      className="text-end fw-bold tabular-nums"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      {formatearPrecioCLP(item.valor_total_inventario || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : metrics?.categoryBreakdown && Object.keys(metrics.categoryBreakdown).length > 0 ? (
        <section className="mb-4" aria-label="Desglose por categoría">
          <h2 className="h5 mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
            Desglose por Categoría (Aggregation Pipeline)
          </h2>
          <div className="data-table-wrapper" tabIndex={0} role="region" aria-label="Tabla de categorías">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th className="text-center">Items</th>
                  <th className="text-center">Unidades</th>
                  <th className="text-end">Valor Inventario</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(metrics.categoryBreakdown).map(([cat, data]) => (
                  <tr key={cat}>
                    <td className="fw-semibold">
                      <span className="badge badge-category">{cat}</span>
                    </td>
                    <td className="text-center tabular-nums">{data.count ?? data.totalProducts ?? '-'}</td>
                    <td className="text-center tabular-nums">{data.totalStock ?? data.units ?? '-'}</td>
                    <td
                      className="text-end fw-bold tabular-nums"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      {formatearPrecioCLP(data.totalValueClp ?? data.value ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Tabla de Alertas de Stock Crítico */}
      <section aria-label="Alertas de reposición urgente">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 mb-0" style={{ fontFamily: 'var(--font-heading)' }}>
            Instrumentos que Requieren Reposición Urgente
          </h2>
          <span className="badge badge-critical">{productosCriticos.length} items</span>
        </div>

        <div className="data-table-wrapper" tabIndex={0} role="region" aria-label="Tabla de stock crítico">
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th className="text-end">Precio CLP</th>
                <th className="text-center">Stock Actual</th>
                <th className="text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              {productosCriticos.map((prod) => (
                <tr key={prod.codigo}>
                  <td className="text-nowrap">
                    <code>{prod.codigo}</code>
                  </td>
                  <td className="fw-semibold">{prod.nombre}</td>
                  <td>
                    <span className="badge badge-category">{prod.categoria}</span>
                  </td>
                  <td className="text-end tabular-nums">{formatearPrecioCLP(prod.precio)}</td>
                  <td className="text-center">
                    <span className="badge badge-critical tabular-nums">
                      {prod.stock <= 0 ? 'AGOTADO (0)' : `${prod.stock} un.`}
                    </span>
                  </td>
                  <td className="text-center">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm py-1 px-2"
                      onClick={() => onReponerStock(prod.codigo)}
                    >
                      ⚡ Reponer +5
                    </button>
                  </td>
                </tr>
              ))}
              {productosCriticos.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted">
                    🎉 Todos los productos cuentan con stock suficiente en bodega.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default KpisTab
