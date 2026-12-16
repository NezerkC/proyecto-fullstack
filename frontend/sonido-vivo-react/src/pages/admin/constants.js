export const CATEGORIAS_VALIDAS = [
  'Cuerdas',
  'Audio Pro',
  'Percusion',
  'Teclados',
  'Vientos',
  'Accesorios',
]

export const MOTIVOS_AJUSTE = [
  'INGRESO_PROVEEDOR',
  'VENTA_DIRECTA_MOSTRADOR',
  'DEVOLUCION_CLIENTE',
  'MERMA_AVERIA',
]

const CLAVES_ESPEC_PRINCIPALES = new Set(['marca', 'modelo', 'imagen', 'descripcion'])

export function extraerEspecificacionesExtra(especificaciones = {}) {
  return Object.entries(especificaciones || {})
    .filter(([clave]) => !CLAVES_ESPEC_PRINCIPALES.has(clave))
    .map(([clave, valor]) => `${clave}: ${valor}`)
    .join('\n')
}

export function construirEspecificaciones(form) {
  const specs = {}
  if (form.especificacionesExtra) {
    form.especificacionesExtra.split('\n').forEach((linea) => {
      const idx = linea.indexOf(':')
      if (idx === -1) return
      const clave = linea.slice(0, idx).trim()
      const valorRaw = linea.slice(idx + 1).trim()
      if (!clave || !valorRaw) return
      if (/^-?\d+(\.\d+)?$/.test(valorRaw)) {
        specs[clave] = Number(valorRaw)
      } else if (valorRaw === 'true' || valorRaw === 'false') {
        specs[clave] = valorRaw === 'true'
      } else {
        specs[clave] = valorRaw
      }
    })
  }
  if (form.marca?.trim()) specs.marca = form.marca.trim()
  if (form.modelo?.trim()) specs.modelo = form.modelo.trim()
  if (form.imagen?.trim()) specs.imagen = form.imagen.trim()
  if (form.descripcion?.trim()) specs.descripcion = form.descripcion.trim()
  return specs
}
