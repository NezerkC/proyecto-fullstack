import { useEffect, useState } from 'react'
import { Alert, Spinner } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import BoletasView from '../components/BoletasView'
import UsuariosAdmin from '../components/UsuariosAdmin'
import { useAuth } from '../context/AuthContext'
import {
  actualizarCliente,
  calcularDescuento,
  cambiarEstadoCliente,
  crearCliente,
  ejecutarLiquidacion,
  obtenerClientes,
} from '../services/clientesApi'
import {
  actualizarProducto,
  ajustarStock,
  cambiarEstadoProducto,
  crearProducto,
  descargarReporteMetricas,
  descontinuarProducto,
  obtenerMetricas,
  obtenerProductos,
  reajustarPrecios,
} from '../services/productosApi'
import ClienteModal from './admin/ClienteModal'
import ClientesTab from './admin/ClientesTab'
import {
  construirEspecificaciones,
  extraerEspecificacionesExtra,
} from './admin/constants'
import KpisTab from './admin/KpisTab'
import LiquidacionesTab from './admin/LiquidacionesTab'
import ProductModal from './admin/ProductModal'
import ProductosTab from './admin/ProductosTab'
import ReajusteTab from './admin/ReajusteTab'
import StockModal from './admin/StockModal'

function AdminPanel() {
  const { usuario, isAdmin, isAuthenticated } = useAuth()

  const [activeTab, setActiveTab] = useState('kpis')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Dashboard Data
  const [metrics, setMetrics] = useState(null)
  const [productos, setProductos] = useState([])
  const [clientes, setClientes] = useState([])
  const [exporting, setExporting] = useState(false)

  // Modal Alta / Edición Producto
  const [showProductModal, setShowProductModal] = useState(false)
  const [isEditingProduct, setIsEditingProduct] = useState(false)
  const [productModalError, setProductModalError] = useState('')
  const [prodForm, setProdForm] = useState({
    codigo: '',
    nombre: '',
    categoria: 'Cuerdas',
    precioClp: '',
    stockDisponible: '',
    marca: '',
    modelo: '',
    imagen: '',
    descripcion: '',
    especificacionesExtra: '',
    tags: '',
  })

  // Modal Ajuste de Stock
  const [showStockModal, setShowStockModal] = useState(false)
  const [stockModalError, setStockModalError] = useState('')
  const [stockAdjustment, setStockAdjustment] = useState({
    codigo: '',
    delta: '1',
    motivo: 'INGRESO_PROVEEDOR',
  })

  // Modal Reajuste de Precios
  const [reajusteForm, setReajusteForm] = useState({
    porcentaje: '5.0',
    categoria: '',
    motivo: 'Ajuste inflacionario semestral',
  })

  // Modal Alta / Edición Cliente Oracle
  const [showClienteModal, setShowClienteModal] = useState(false)
  const [isEditingCliente, setIsEditingCliente] = useState(false)
  const [clienteModalError, setClienteModalError] = useState('')
  const [clienteForm, setClienteForm] = useState({
    id: '',
    rut: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    commune: '',
    region: 'Valparaíso',
  })

  // Tab Liquidaciones Oracle
  const [processDate, setProcessDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [liquidationResult, setLiquidationResult] = useState(null)
  const [liquidationLoading, setLiquidationLoading] = useState(false)
  const [liquidationError, setLiquidationError] = useState('')

  // Previsualización Descuento
  const [discountCustomerId, setDiscountCustomerId] = useState('')
  const [discountGrossClp, setDiscountGrossClp] = useState('100000')
  const [discountPreview, setDiscountPreview] = useState(null)
  const [discountLoading, setDiscountLoading] = useState(false)
  const [discountError, setDiscountError] = useState('')

  const cargarDatosAdmin = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const [prodsData, metricsData, clientesData] = await Promise.allSettled([
        obtenerProductos({ size: 100 }),
        obtenerMetricas(),
        obtenerClientes(),
      ])

      const errores = []

      if (prodsData.status === 'fulfilled' && prodsData.value) {
        setProductos(prodsData.value)
      } else if (prodsData.status === 'rejected') {
        setProductos([])
        errores.push(`productos (${prodsData.reason?.message || 'sin respuesta'})`)
      }

      if (metricsData.status === 'fulfilled' && metricsData.value) {
        setMetrics(metricsData.value)
      } else if (metricsData.status === 'rejected') {
        errores.push(`métricas (${metricsData.reason?.message || 'sin respuesta'})`)
      }

      if (clientesData.status === 'fulfilled' && clientesData.value) {
        setClientes(clientesData.value)
      } else if (clientesData.status === 'rejected') {
        errores.push(`clientes (${clientesData.reason?.message || 'sin respuesta'})`)
      }

      if (errores.length > 0) {
        setErrorMsg(`No se pudo cargar: ${errores.join(', ')}.`)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error cargando datos administrativos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      void cargarDatosAdmin()
    }
  }, [isAuthenticated, isAdmin])

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="py-5 text-center">
        <div className="p-4 bg-white rounded border mx-auto shadow-sm" style={{ maxWidth: '450px' }}>
          <div style={{ fontSize: '3rem' }}>🔐</div>
          <h4 className="fw-bold mt-2">Área Restringida</h4>
          <p className="text-muted small">
            Debes iniciar sesión con rol <code>ROLE_ADMIN</code> para acceder al panel de
            administración y gobernanza.
          </p>
          <Link to="/login" className="btn btn-primary mt-2">
            Iniciar Sesión como Admin
          </Link>
        </div>
      </div>
    )
  }

  const handleOpenCreateProduct = () => {
    setIsEditingProduct(false)
    setProductModalError('')
    setProdForm({
      codigo: '',
      nombre: '',
      categoria: 'Cuerdas',
      precioClp: '',
      stockDisponible: '',
      marca: '',
      modelo: '',
      imagen: '',
      descripcion: '',
      especificacionesExtra: '',
      tags: '',
    })
    setShowProductModal(true)
  }

  const handleOpenEditProduct = (prod) => {
    const specs = prod.especificaciones || {}
    setIsEditingProduct(true)
    setProductModalError('')
    setProdForm({
      codigo: prod.codigo,
      nombre: prod.nombre,
      categoria: prod.categoria,
      precioClp: prod.precio,
      stockDisponible: prod.stock,
      marca: specs.marca ?? (prod.marca && prod.marca !== 'Sonido Vivo' ? prod.marca : ''),
      modelo: specs.modelo ?? prod.modelo ?? '',
      imagen: specs.imagen ?? prod.imagen ?? '',
      descripcion: specs.descripcion ?? prod.descripcion ?? '',
      especificacionesExtra: extraerEspecificacionesExtra(specs),
      tags: Array.isArray(prod.tags) ? prod.tags.join(', ') : '',
    })
    setShowProductModal(true)
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setProductModalError('')
    setSuccessMsg('')
    try {
      const tagsArray = prodForm.tags
        ? prodForm.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : []
      const especificaciones = construirEspecificaciones(prodForm)

      if (isEditingProduct) {
        await actualizarProducto(prodForm.codigo, {
          nombre: prodForm.nombre,
          categoria: prodForm.categoria,
          precioClp: Number(prodForm.precioClp),
          stockDisponible: Number(prodForm.stockDisponible),
          especificaciones,
          tags: tagsArray,
        })
        setSuccessMsg(`Producto ${prodForm.codigo} actualizado exitosamente.`)
      } else {
        await crearProducto({
          codigo: prodForm.codigo,
          nombre: prodForm.nombre,
          categoria: prodForm.categoria,
          precioClp: Number(prodForm.precioClp),
          stockDisponible: Number(prodForm.stockDisponible),
          especificaciones,
          tags: tagsArray,
        })
        setSuccessMsg(`Producto ${prodForm.codigo} creado en MongoDB.`)
      }
      setShowProductModal(false)
      cargarDatosAdmin()
    } catch (err) {
      setProductModalError(err.message || 'Error con producto')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenStockModal = (codigo, defaultDelta = '1') => {
    setStockModalError('')
    setStockAdjustment({
      codigo,
      delta: defaultDelta,
      motivo: 'INGRESO_PROVEEDOR',
    })
    setShowStockModal(true)
  }

  const handleAjustarStock = async (e) => {
    e.preventDefault()
    const rawDelta = String(stockAdjustment.delta ?? '').trim()
    const parsedDelta = /^-?\d+$/.test(rawDelta) ? Number.parseInt(rawDelta, 10) : Number.NaN
    if (!Number.isInteger(parsedDelta) || parsedDelta === 0) {
      setStockModalError('La variación de stock debe ser un entero distinto de 0.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    setStockModalError('')
    setSuccessMsg('')
    try {
      await ajustarStock(stockAdjustment.codigo, parsedDelta, stockAdjustment.motivo)
      const deltaLabel = parsedDelta > 0 ? `+${parsedDelta}` : String(parsedDelta)
      setSuccessMsg(`Stock de ${stockAdjustment.codigo} ajustado (${deltaLabel}).`)
      setShowStockModal(false)
      cargarDatosAdmin()
    } catch (err) {
      setStockModalError(`Error al ajustar stock: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleReactivar = async (prod) => {
    const nuevoEstado = (prod.stock || 0) > 0 ? 'ACTIVO' : 'AGOTADO'
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      await cambiarEstadoProducto(prod.codigo, nuevoEstado)
      setSuccessMsg(`Producto ${prod.codigo} reactivado (${nuevoEstado}).`)
      cargarDatosAdmin()
    } catch (err) {
      setErrorMsg(`Error al reactivar: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleDescontinuar = async (codigo) => {
    if (!window.confirm(`¿Seguro que deseas descontinuar el producto ${codigo}?`)) {
      return
    }
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      await descontinuarProducto(codigo)
      setSuccessMsg(`Producto ${codigo} descontinuado con éxito.`)
      cargarDatosAdmin()
    } catch (err) {
      setErrorMsg(`Error al descontinuar: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleReajustePrecios = async (e) => {
    e.preventDefault()
    const pct = Number(reajusteForm.porcentaje)
    if (!Number.isFinite(pct) || pct === 0 || pct < -50 || pct > 100) {
      setErrorMsg('El porcentaje de reajuste debe ser un número entre -50 y 100 (distinto de 0).')
      return
    }
    if (!window.confirm(`¿Aplicar ajuste masivo de ${pct}% a los precios?`)) {
      return
    }
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await reajustarPrecios(
        pct,
        reajusteForm.categoria || null,
        reajusteForm.motivo
      )
      setSuccessMsg(
        `Reajuste masivo completado. Registros actualizados: ${res.updatedCount ?? res.affected ?? 'Varios'}.`
      )
      cargarDatosAdmin()
    } catch (err) {
      setErrorMsg(`Error en reajuste masivo: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenCreateCliente = () => {
    setIsEditingCliente(false)
    setClienteModalError('')
    setClienteForm({
      id: '',
      rut: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      commune: '',
      region: 'Valparaíso',
    })
    setShowClienteModal(true)
  }

  const handleOpenEditCliente = (c) => {
    setIsEditingCliente(true)
    setClienteModalError('')
    setClienteForm({
      id: c.id,
      rut: c.rut,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone,
      commune: c.commune,
      region: c.region,
    })
    setShowClienteModal(true)
  }

  const handleSaveCliente = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setClienteModalError('')
    setSuccessMsg('')
    try {
      if (isEditingCliente) {
        await actualizarCliente(clienteForm.id, clienteForm)
        setSuccessMsg(`Cliente ${clienteForm.rut} actualizado en Oracle DB.`)
      } else {
        await crearCliente(clienteForm)
        setSuccessMsg(`Cliente ${clienteForm.rut} registrado en Oracle DB.`)
      }
      setShowClienteModal(false)
      cargarDatosAdmin()
    } catch (err) {
      setClienteModalError(err.message || 'Error al guardar cliente en Oracle')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleClienteActivo = async (cliente) => {
    const activoActual = cliente.activo !== false
    const confirmado = window.confirm(
      activoActual
        ? `¿Deseas desactivar al cliente ${cliente.firstName} ${cliente.lastName} (${cliente.rut})? Sus ventas históricas se conservarán, pero no podrá seleccionarse en nuevas compras.`
        : `¿Deseas reactivar al cliente ${cliente.firstName} ${cliente.lastName} (${cliente.rut})?`
    )
    if (!confirmado) return

    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      await cambiarEstadoCliente(cliente.id, !activoActual)
      setSuccessMsg(
        `Cliente ${cliente.rut} ${activoActual ? 'desactivado' : 'reactivado'} en Oracle DB.`
      )
      cargarDatosAdmin()
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo cambiar el estado del cliente.')
    } finally {
      setLoading(false)
    }
  }

  const handleExportMetrics = async (format) => {
    setExporting(true)
    setErrorMsg('')
    try {
      const { blob, filename } = await descargarReporteMetricas(format)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      setSuccessMsg(`Reporte ${filename} descargado exitosamente.`)
    } catch (err) {
      setErrorMsg(`Error al exportar métricas (${format}): ${err.message}`)
    } finally {
      setExporting(false)
    }
  }

  const handleEjecutarLiquidacion = async (e) => {
    e.preventDefault()
    setLiquidationLoading(true)
    setLiquidationError('')
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const result = await ejecutarLiquidacion(processDate)
      setLiquidationResult(result)
      setSuccessMsg(`Liquidación completada: ${result.processedCustomers} clientes procesados.`)
    } catch (err) {
      setLiquidationError(err.message || 'Error al ejecutar liquidación Oracle')
    } finally {
      setLiquidationLoading(false)
    }
  }

  const handleCalcularDescuento = async (e) => {
    e.preventDefault()
    const trimmedId = String(discountCustomerId).trim()
    const gross = Number(discountGrossClp)
    if (!trimmedId) {
      setDiscountError('Ingresa un ID de cliente Oracle válido.')
      return
    }
    if (!Number.isFinite(gross) || gross <= 0) {
      setDiscountError('El monto bruto debe ser mayor a 0 CLP.')
      return
    }
    setDiscountLoading(true)
    setDiscountError('')
    try {
      const res = await calcularDescuento(trimmedId, gross)
      setDiscountPreview({
        customerId: trimmedId,
        grossAmountClp: gross,
        discountClp: res.discountClp ?? 0,
        netAmountClp: gross - (res.discountClp ?? 0),
      })
    } catch (err) {
      setDiscountError(err.message || 'Error al calcular descuento')
    } finally {
      setDiscountLoading(false)
    }
  }

  const totalStockUnidades =
    metrics?.kpis?.unidadesTotales ??
    metrics?.totalUnitsInStock ??
    productos.reduce((acc, p) => acc + (p.stock || 0), 0)
  const valorTotalInventario =
    metrics?.kpis?.capitalTotalEnBodega ??
    metrics?.totalInventoryValueClp ??
    productos.reduce((acc, p) => acc + (p.precio || 0) * (p.stock || 0), 0)
  const categoriasActivasCount =
    metrics?.kpis?.categoriasActivas ??
    new Set(productos.map((p) => p.categoria)).size
  const productosCriticos = productos.filter(
    (p) => p.estado !== 'DESCONTINUADO' && (p.stock || 0) < 5
  )

  return (
    <div className="admin-dashboard-page">
      {/* Top Admin Header Strip */}
      <div className="admin-header p-3 rounded mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2 text-white">
        <div className="d-flex align-items-center gap-3">
          <span className="badge-admin">PANEL ADMIN</span>
          <span className="admin-user-tag">
            👤 {usuario?.username} &bull; MongoDB + Oracle
          </span>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={cargarDatosAdmin}
            disabled={loading}
          >
            {loading ? <Spinner animation="border" size="sm" className="me-1" /> : '🔄'} Recargar
          </button>
        </div>
      </div>

      {errorMsg && (
        <Alert variant="danger" dismissible onClose={() => setErrorMsg('')} className="mb-4">
          {errorMsg}
        </Alert>
      )}
      {successMsg && (
        <Alert variant="success" dismissible onClose={() => setSuccessMsg('')} className="mb-4">
          {successMsg}
        </Alert>
      )}

      {/* Admin Layout: 2 Columnas (Sidebar + Main) */}
      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Navegación del panel de gestión">
          <div className="admin-sidebar-header">
            <h3 className="h5 mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
              Menú de Gestión
            </h3>
            <small className="text-muted">Administración General</small>
          </div>

          <nav className="admin-nav">
            <ul className="list-unstyled mb-0">
              <li>
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'kpis' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('kpis')}
                >
                  📊 Dashboard General
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'productos' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('productos')}
                >
                  📦 Mantenedor Productos
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'reajuste' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('reajuste')}
                >
                  📈 Reajuste de Precios
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'clientes' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('clientes')}
                >
                  👥 Clientes Oracle
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'boletas' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('boletas')}
                >
                  🧾 Boletas y Órdenes
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'usuarios' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('usuarios')}
                >
                  🔐 Usuarios y Roles
                </button>
              </li>
              <li className="mt-2">
                <button
                  type="button"
                  className={`btn w-100 text-start border-0 ${activeTab === 'liquidaciones' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab('liquidaciones')}
                >
                  ⚖️ Liquidaciones Oracle
                </button>
              </li>
              <li className="mt-3 pt-3 border-top">
                <Link to="/" className="btn btn-outline-primary btn-sm w-100 text-center">
                  🏪 Ver Tienda Pública
                </Link>
              </li>
            </ul>
          </nav>

          <div className="admin-sidebar-info mt-4 pt-3 border-top">
            <small className="text-muted d-block mb-1">
              <strong>Sucursal:</strong>
            </small>
            <span className="small text-dark fw-bold">Viña del Mar Central (Casa Matriz)</span>
          </div>
        </aside>

        <main className="admin-main">
          {activeTab === 'kpis' && (
            <KpisTab
              productos={productos}
              productosCriticos={productosCriticos}
              totalStockUnidades={totalStockUnidades}
              valorTotalInventario={valorTotalInventario}
              categoriasActivasCount={categoriasActivasCount}
              metrics={metrics}
              clientes={clientes}
              exporting={exporting}
              onExportMetrics={handleExportMetrics}
              onReponerStock={(codigo) => handleOpenStockModal(codigo, '5')}
            />
          )}

          {activeTab === 'productos' && (
            <ProductosTab
              productos={productos}
              loading={loading}
              onOpenCreateProduct={handleOpenCreateProduct}
              onOpenEditProduct={handleOpenEditProduct}
              onOpenStockModal={(codigo) => handleOpenStockModal(codigo, '1')}
              onReactivar={handleReactivar}
              onDescontinuar={handleDescontinuar}
            />
          )}

          {activeTab === 'reajuste' && (
            <ReajusteTab
              reajusteForm={reajusteForm}
              setReajusteForm={setReajusteForm}
              onSubmit={handleReajustePrecios}
              loading={loading}
            />
          )}

          {activeTab === 'clientes' && (
            <ClientesTab
              clientes={clientes}
              onOpenCreateCliente={handleOpenCreateCliente}
              onOpenEditCliente={handleOpenEditCliente}
              onToggleClienteActivo={handleToggleClienteActivo}
            />
          )}

          {activeTab === 'boletas' && <BoletasView titulo="Boletas y Órdenes" />}

          {activeTab === 'usuarios' && <UsuariosAdmin />}

          {activeTab === 'liquidaciones' && (
            <LiquidacionesTab
              processDate={processDate}
              setProcessDate={setProcessDate}
              liquidationResult={liquidationResult}
              liquidationLoading={liquidationLoading}
              liquidationError={liquidationError}
              setLiquidationError={setLiquidationError}
              onEjecutarLiquidacion={handleEjecutarLiquidacion}
              discountCustomerId={discountCustomerId}
              setDiscountCustomerId={setDiscountCustomerId}
              discountGrossClp={discountGrossClp}
              setDiscountGrossClp={setDiscountGrossClp}
              discountPreview={discountPreview}
              discountLoading={discountLoading}
              discountError={discountError}
              setDiscountError={setDiscountError}
              onCalcularDescuento={handleCalcularDescuento}
            />
          )}
        </main>
      </div>

      <ProductModal
        show={showProductModal}
        onClose={() => {
          setShowProductModal(false)
          setProductModalError('')
        }}
        onSubmit={handleSaveProduct}
        isEditing={isEditingProduct}
        error={productModalError}
        clearError={() => setProductModalError('')}
        form={prodForm}
        setForm={setProdForm}
        loading={loading}
      />

      <StockModal
        show={showStockModal}
        onClose={() => {
          setShowStockModal(false)
          setStockModalError('')
        }}
        onSubmit={handleAjustarStock}
        error={stockModalError}
        clearError={() => setStockModalError('')}
        adjustment={stockAdjustment}
        setAdjustment={setStockAdjustment}
        loading={loading}
      />

      <ClienteModal
        show={showClienteModal}
        onClose={() => {
          setShowClienteModal(false)
          setClienteModalError('')
        }}
        onSubmit={handleSaveCliente}
        isEditing={isEditingCliente}
        error={clienteModalError}
        clearError={() => setClienteModalError('')}
        form={clienteForm}
        setForm={setClienteForm}
        loading={loading}
      />
    </div>
  )
}

export default AdminPanel
