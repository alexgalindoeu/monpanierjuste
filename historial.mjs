// Historial mensual de precios: katalog/historial.json guarda una foto por mes (la última del mes gana).
// Añadir o actualizar la foto del mes del catálogo actual: node historial.mjs
// Formato (compacto, para el repo):
//   { v: 1, meses: ['2026-12', …], cadenas: ['Aldi', …],
//     p: { <id del producto (columna 6)>: { q: [cantidad por mes], c: { <índice en cadenas>: [céntimos por mes] } } } }
// q = gramos o mililitros del envase (o piezas si la unidad es «piece»), deducido de precio ÷ precio por unidad.
// Los huecos son null: un mes sin dato no se inventa ni se interpola.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const PLIK = new URL('./katalog/historial.json', import.meta.url)
export const vacio = () => ({ v: 1, meses: [], cadenas: [], p: {} })
export const cargar = () => existsSync(PLIK) ? JSON.parse(readFileSync(PLIK, 'utf8')) : vacio()

// Cantidad del envase a partir de precio y precio por unidad (kg y l → g y ml).
export function cantidad(p) {
  for (const v of Object.values(p[5])) if (v[0] > 0 && v[1] > 0) {
    const x = v[0] / v[1]
    return p[4] === 'piece' ? Math.round(x * 100) / 100 : Math.round(x * 1000)
  }
  return null
}

// Devuelve un historial nuevo con la foto del catálogo D en su mes (D.fecha). No modifica H.
export function foto(H, D) {
  const mes = D.fecha.slice(0, 7)
  const h = JSON.parse(JSON.stringify(H))
  let m = h.meses.indexOf(mes)
  if (m < 0) {
    if (h.meses.length && mes < h.meses.at(-1)) throw Error(`El catálogo (${mes}) es anterior al último mes del historial (${h.meses.at(-1)})`)
    h.meses.push(mes); m = h.meses.length - 1
  }
  const n = h.meses.length
  const idx = nombre => { let i = h.cadenas.indexOf(nombre); if (i < 0) { h.cadenas.push(nombre); i = h.cadenas.length - 1 } return i }
  const pad = (a = []) => { while (a.length < n) a.push(null); return a }
  // Al repetir un mes, se borra su columna antes de rellenarla (un producto retirado no conserva el precio viejo).
  for (const x of Object.values(h.p)) { pad(x.q)[m] = null; for (const a of Object.values(x.c)) pad(a)[m] = null }
  for (const p of D.productos) {
    if (p[10]) continue // productos «à vérifier»: no entran en el historial
    const x = h.p[p[6]] ||= { q: [], c: {} }
    pad(x.q)[m] = cantidad(p)
    for (const [k, v] of Object.entries(p[5])) if (v[0] > 0) pad(x.c[idx(D.cadenas[k].n)] ||= [])[m] = v[0]
  }
  // Recorta los null del final para no inflar el fichero.
  const corta = a => { while (a.length && a.at(-1) == null) a.pop(); return a }
  for (const [id, x] of Object.entries(h.p)) {
    corta(x.q); for (const [k, a] of Object.entries(x.c)) if (!corta(a).length) delete x.c[k]
    if (!Object.keys(x.c).length) delete h.p[id]
  }
  return h
}

// Series de un producto: [{ cadena, puntos: [[índice de mes, céntimos], …] }], solo con al menos dos meses con precio.
export function series(H, id) {
  const x = H.p[id]
  if (!x) return []
  return Object.entries(x.c).map(([k, a]) => ({ cadena: H.cadenas[k], puntos: a.map((v, i) => [i, v]).filter(([, v]) => v != null) }))
    .filter(s => s.puntos.length >= 2)
}

const eur = g => (g / 100).toFixed(2).replace('.', ',') + '\u00a0€'
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const MES = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
export const mesCorto = ym => `${MES[+ym.slice(5, 7) - 1]} ${ym.slice(2, 4)}`
// Colores de línea con contraste AA sobre marfil; además cada línea lleva su propio trazo (sin depender del color).
const COLORES = ['#103e35', '#b43e23', '#5b4a00', '#3d4f8a']
const TRAZOS = ['', '6 4', '2 3', '10 3 2 3']

// Etiqueta (rebranding): el precio más bajo del gráfico va en una etiqueta amarilla colgada del punto.
function etiquetaMin(lineas, X, Y, fmt, xMax) {
  let m = null
  for (const l of lineas) for (const [x, v] of l.puntos) if (!m || v < m.v) m = { x, v }
  if (!m) return ''
  const t = fmt(Math.round(m.v)), w = t.length * 7 + 18, px = X(m.x), py = Y(m.v), izq = px + 8 + w > xMax
  const d = izq ? `M${px - 6} ${py}l-7 -9h-${w}v18h${w}z` : `M${px + 6} ${py}l7 -9h${w}v18h-${w}z`
  const hx = izq ? px - 15 : px + 15, tx = izq ? px - 21 - (w - 18) : px + 21
  return `<g class="hist-min"><path d="${d}" fill="#ffca3b"/><circle cx="${hx}" cy="${py}" r="2" fill="#faf8ef"/><text x="${tx}" y="${py + 4}" fill="#103e35" style="font:500 12px Plex,'IBM Plex Mono',monospace">${esc(t)}</text></g>`
}

// Gráfico SVG de líneas (precio por mes y enseigne) + tabla con los mismos datos. Cadena vacía si no hay historial.
// lineas: [{ nombre, puntos: [[x, valor], …] }]; etiquetas: texto de cada x; fmt: formato de los valores.
export function grafico(lineas, etiquetas, { titulo, fmt = eur, base = null, id = "hist" } = {}) {
  lineas = lineas.filter(l => l.puntos.length >= 2).slice(0, COLORES.length)
  if (!lineas.length) return ''
  const W = 640, H = 240, L = 64, R = 16, T = 16, B = 34
  const xs = lineas.flatMap(l => l.puntos.map(p => p[0])), vs = lineas.flatMap(l => l.puntos.map(p => p[1]))
  const x0 = Math.min(...xs), x1 = Math.max(...xs)
  let y0 = Math.min(...vs, base ?? Infinity), y1 = Math.max(...vs, base ?? -Infinity)
  const marg = (y1 - y0) * 0.12 || Math.max(1, y1 * 0.05); y0 = Math.max(0, y0 - marg); y1 += marg
  const X = x => L + (x1 === x0 ? (W - L - R) / 2 : (x - x0) / (x1 - x0) * (W - L - R))
  const Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B)
  const marcas = [0, 0.5, 1].map(f => y0 + f * (y1 - y0))
  const cadaX = Math.max(1, Math.ceil((x1 - x0 + 1) / 8))
  const ejeX = []; for (let x = x0; x <= x1; x += cadaX) ejeX.push(x)
  const svg = `<svg class="hist-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${esc(titulo)}</title>
    ${marcas.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="hist-grid"/><text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${esc(fmt(Math.round(v)))}</text>`).join('')}
    ${base != null ? `<line x1="${L}" x2="${W - R}" y1="${Y(base).toFixed(1)}" y2="${Y(base).toFixed(1)}" class="hist-base"/>` : ''}
    ${ejeX.map(x => `<text x="${X(x).toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(etiquetas[x] ?? '')}</text>`).join('')}
    ${lineas.map((l, i) => `<polyline fill="none" stroke="${COLORES[i]}" stroke-width="2.5"${TRAZOS[i] ? ` stroke-dasharray="${TRAZOS[i]}"` : ''} points="${l.puntos.map(([x, v]) => `${X(x).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>${l.puntos.map(([x, v]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.5" fill="#faf8ef" stroke="${COLORES[i]}" stroke-width="2"/>`).join('')}`).join('')}
    ${etiquetaMin(lineas, X, Y, fmt, W - R)}
  </svg>`
  const leyenda = `<ul class="hist-ley">${lineas.map((l, i) => `<li><svg width="28" height="10" aria-hidden="true"><line x1="0" x2="28" y1="5" y2="5" stroke="${COLORES[i]}" stroke-width="3"${TRAZOS[i] ? ` stroke-dasharray="${TRAZOS[i]}"` : ''}/></svg>${esc(l.nombre)}</li>`).join('')}</ul>`
  const cols = [...new Set(xs)].sort((a, b) => a - b)
  const tabla = `<details class="hist-datos"><summary>Voir les données</summary><div class="kt-wrap"><table class="kt"><thead><tr><th scope="col"></th>${cols.map(x => `<th scope="col">${esc(etiquetas[x] ?? '')}</th>`).join('')}</tr></thead><tbody>${lineas.map(l => { const m = new Map(l.puntos); return `<tr><th scope="row">${esc(l.nombre)}</th>${cols.map(x => `<td>${m.has(x) ? esc(fmt(m.get(x))) : '–'}</td>`).join('')}</tr>` }).join('')}</tbody></table></div></details>`
  return `<figure class="hist">${svg}${leyenda}${tabla}</figure>`
}

// Bloque «Évolution du prix» de una ficha (cadena vacía sin al menos dos meses de datos).
export function historialFicha(H, id) {
  const s = series(H, id)
  if (!s.length) return ''
  const etiquetas = H.meses.map(mesCorto)
  return `<h2>Évolution du prix</h2><p>Prix relevé chaque mois (dernier relevé du mois) dans chaque enseigne.</p>${grafico(s.map(x => ({ nombre: x.cadena, puntos: x.puntos })), etiquetas, { titulo: 'Évolution du prix par mois et par enseigne' })}`
}

// ───────── Índice mensual del panier ─────────
// Índice encadenado (base 100 el primer mes): entre cada mes y el último mes con índice, media geométrica de
// precio nuevo ÷ precio anterior de los productos con precio en los dos meses, en la misma enseigne y con el mismo envase.
// Las variaciones de más del doble o de menos de la mitad se descartan (casi siempre son errores de lectura).
export const MIN_PARES = 30
export function indicePanier(H, { cadena = null, min = MIN_PARES } = {}) {
  const k = cadena == null ? null : String(H.cadenas.indexOf(cadena))
  const valores = H.meses.map(() => null), pares = H.meses.map(() => 0)
  if (!H.meses.length) return { valores, pares }
  valores[0] = 100
  let ult = 0
  for (let m = 1; m < H.meses.length; m++) {
    let suma = 0, n = 0
    for (const x of Object.values(H.p)) {
      if (x.q[m] == null || x.q[m] !== x.q[ult]) continue
      for (const [c, a] of Object.entries(x.c)) {
        if (k != null && c !== k) continue
        const r = a[m] / a[ult]
        if (!(r > 0.5 && r < 2)) continue
        suma += Math.log(r); n++
      }
    }
    pares[m] = n
    if (n >= min) { valores[m] = Math.round(valores[ult] * Math.exp(suma / n) * 10) / 10; ult = m }
  }
  return { valores, pares }
}

// ───────── Réduflation («shrinkflation») ─────────
// Productos cuyo envase ha encogido al menos un 3 % de un mes con dato al siguiente sin bajar de precio en proporción:
// alza = subida oculta del precio por unidad (precio más bajo entre enseignes).
export function reduflation(H, { umbral = 0.03 } = {}) {
  const out = []
  for (const [id, x] of Object.entries(H.p)) {
    const meses = x.q.map((q, m) => [m, q]).filter(([, q]) => q != null)
    for (let i = 1; i < meses.length; i++) {
      const [m0, q0] = meses[i - 1], [m1, q1] = meses[i]
      if (!(q1 < q0 * (1 - umbral))) continue
      const precio = m => Math.min(...Object.values(x.c).map(a => a[m]).filter(v => v != null))
      const p0 = precio(m0), p1 = precio(m1)
      if (!isFinite(p0) || !isFinite(p1)) continue
      const alza = (p1 / q1) / (p0 / q0) - 1
      if (alza > 0.005) out.push({ id, mes: m1, mesAntes: m0, q0, q1, p0, p1, alza: Math.round(alza * 1000) / 10 })
    }
  }
  return out.sort((a, b) => b.mes - a.mes || b.alza - a.alza)
}

// Uso desde la línea de órdenes: añade la foto del catálogo actual.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const D = JSON.parse(readFileSync(new URL('./katalog/katalog.json', import.meta.url), 'utf8'))
  const h = foto(cargar(), D)
  writeFileSync(PLIK, JSON.stringify(h))
  console.log('Historial:', h.meses.join(', '), '·', Object.keys(h.p).length, 'productos')
}
