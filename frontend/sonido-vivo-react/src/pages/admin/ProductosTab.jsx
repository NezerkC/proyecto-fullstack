import { formatearPrecioCLP } from '../../data/productos'

function ProductosTab({
  productos,
  loading,
  onOpenCreateProduct,
  onOpenEditProduct,
  onOpenStockModal,
  onReactivar,
  onDescontinuar,
}) {
  return (
    <div className="productos-crud-section">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h1 className="h3 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
            Catálogo de Productos ({productos.length})
          </h1>
          <p className="text-muted small mb-0">
            Administración directa de documentos en colección MongoDB <code>sonido_vivo_nosql.productos</code>.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenCreateProduct}
        >
          + Crear Producto
        </button>
      </div>

      <div className="data-table-wrapper" tabIndex={0} role="region" aria-label="Tabla de mantenedor de productos">
        <table className="data-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th className="text-end">Precio CLP</th>
              <th className="text-center">Stock</th>
              <th className="text-center">Estado</th>
              <th className="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  No hay productos
                </td>
              </tr>
            )}
            {productos.map((prod) => (
              <tr key={prod.codigo}>
                <td className="text-nowrap">
                  <code>{prod.codigo}</code>
                </td>
                <td className="fw-semibold">{prod.nombre}</td>
                <td>
                  <span className="badge badge-category">{prod.categoria}</span>
                </td>
                <td className="text-end tabular-nums fw-semibold">{formatearPrecioCLP(prod.precio)}</td>
                <td className="text-center">
                  <span
                    className={`badge tabular-nums ${
                      prod.stock <= 0
                        ? 'badge-danger'
                        : prod.stock < 5
                          ? 'badge-critical'
                          : 'badge-ok'
                    }`}
                  >
                    {prod.stock}
                  </span>
                </td>
                <td className="text-center">
                  <span
                    className={`badge ${
                      prod.estado === 'DESCONTINUADO'
                        ? 'badge-danger'
                        : prod.estado === 'AGOTADO'
                          ? 'badge-critical'
                          : 'badge-ok'
                    }`}
                  >
                    {prod.estado || 'ACTIVO'}
                  </span>
                </td>
                <td className="text-center">
                  <div className="d-flex justify-content-center gap-1">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm py-1 px-2"
                      onClick={() => onOpenEditProduct(prod)}
                      title="Editar producto"
                      aria-label={`Editar producto ${prod.codigo}`}
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm py-1 px-2"
                      onClick={() => onOpenStockModal(prod.codigo)}
                      title={
                        prod.estado === 'DESCONTINUADO'
                          ? 'Producto descontinuado: reactívalo antes de ajustar stock'
                          : 'Ajustar stock'
                      }
                      aria-label={`Ajustar stock ${prod.codigo}`}
                      disabled={prod.estado === 'DESCONTINUADO'}
                    >
                      ⚡
                    </button>
                    {prod.estado === 'DESCONTINUADO' ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm py-1 px-2 text-success"
                        onClick={() => onReactivar(prod)}
                        title="Reactivar producto"
                        aria-label={`Reactivar producto ${prod.codigo}`}
                        disabled={loading}
                      >
                        ♻️
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm py-1 px-2 text-danger"
                        onClick={() => onDescontinuar(prod.codigo)}
                        title="Descontinuar producto"
                        aria-label={`Descontinuar producto ${prod.codigo}`}
                        disabled={loading}
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ProductosTab
