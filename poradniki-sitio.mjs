// Enlaza la sección «Guides» (carpeta poradniki/) (poradniki.mjs, que es pura) con el catálogo real y con las carpetas del proyecto.
// pages.mjs, build.mjs y server.mjs usan solo este módulo. Resultado cacheado: se calcula una vez por proceso.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import catalog from './data.js'
import { KATALOG, RUTA } from './katalog.mjs'
import { construirSeccion, leerArticulos } from './poradniki.mjs'

export const DIR_ARTICULOS = fileURLToPath(new URL('./poradniki/articulos/', import.meta.url))
export const DIR_IMAGENES = fileURLToPath(new URL('./poradniki/img/', import.meta.url))
// Vista previa local de borradores: PORADNIKI_BORRADORES=1 node server.mjs. build.mjs se niega a compilar con ella.
export const VISTA_PREVIA = process.env.PORADNIKI_BORRADORES === '1'

let cache = null
export function seccionPoradniki() {
  return cache ||= construirSeccion({
    raws: leerArticulos(DIR_ARTICULOS), hoy: new Date().toISOString().slice(0, 10), K: KATALOG, incluirBorradores: VISTA_PREVIA,
    rutaProducto: p => RUTA.get(p), storePath: n => catalog.storePath(n), brandIcon: catalog.brandIcon,
    existeImagen: n => existsSync(DIR_IMAGENES + n)
  })
}
export const poradnikiPages = () => seccionPoradniki().pages
export const PORADNIKI_COUNT = seccionPoradniki().pages.length
