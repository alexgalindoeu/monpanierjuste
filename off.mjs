// Composición de los productos con EAN desde Open Food Facts (API pública), con caché en katalog/off.json.
// Uso: node off.mjs [--max 500]   (como mucho una petición por segundo; se puede cortar y retomar)
// Datos: Open Food Facts, ODbL (https://opendatacommons.org/licenses/odbl/1-0/). No se raspa ninguna web de las cadenas.
// Formato de la caché (lo lee katalog.mjs):
//   { <EAN>: { i: ingredientes, a: [alérgenos], t: [trazas], g: Nutri-Score a–e, v: NOVA 1–4, n: [8 valores por 100 g], f: fecha }
//     <EAN>: 0 }  ← no está en Open Food Facts (se vuelve a preguntar pasados 90 días)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const RAIZ = new URL('./', import.meta.url)
const CACHE = new URL('katalog/off.json', RAIZ)
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d }
const MAX = +arg('--max', 500)
const PAUSA = 1000 // ms entre el inicio de dos peticiones
// Open Food Facts pide identificar la aplicación; se puede cambiar con la variable OFF_UA.
const UA = process.env.OFF_UA || 'comparateur-prix-statique/1.0 (+https://world.openfoodfacts.org/)'
const CAMPOS = 'ingredients_text_fr,ingredients_text,allergens_tags,traces_tags,nutriscore_grade,nova_group,nutriments'

// Los 14 alérgenos de la UE: etiqueta de Open Food Facts → código corto de katalog.mjs
const ALERGENOS = { 'en:gluten': 'gl', 'en:crustaceans': 'sk', 'en:eggs': 'ja', 'en:fish': 'ry', 'en:peanuts': 'ar', 'en:soybeans': 'so', 'en:milk': 'ml', 'en:nuts': 'or',
  'en:celery': 'se', 'en:mustard': 'go', 'en:sesame-seeds': 'sz', 'en:sulphur-dioxide-and-sulphites': 'si', 'en:lupin': 'lu', 'en:molluscs': 'mi' }
// Mismo orden que WARTOSCI en katalog.mjs
const NUTRIMENTOS = ['energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g', 'sugars_100g', 'fiber_100g', 'proteins_100g', 'salt_100g']

export function resumen(p, hoy) {
  const r = { f: hoy }
  const ing = (p.ingredients_text_fr || p.ingredients_text || '').trim()
  if (ing) r.i = ing.slice(0, 2000)
  const cod = l => [...new Set((l || []).map(x => ALERGENOS[x]).filter(Boolean))]
  const a = cod(p.allergens_tags), t = cod(p.traces_tags).filter(x => !a.includes(x))
  if (a.length) r.a = a
  if (t.length) r.t = t
  if (/^[a-e]$/.test(p.nutriscore_grade || '')) r.g = p.nutriscore_grade
  if ([1, 2, 3, 4].includes(+p.nova_group)) r.v = +p.nova_group
  const n = NUTRIMENTOS.map(k => { const v = p.nutriments?.[k]; return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null })
  if (n.some(v => v != null)) r.n = n
  return Object.keys(r).length > 1 ? r : 0
}

const espera = ms => new Promise(r => setTimeout(r, ms))
async function pide(ean) {
  for (let intento = 0; intento < 4; intento++) {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${CAMPOS}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }).catch(e => ({ ok: false, status: 599, error: e }))
    if (res.status === 404) return null
    if (res.ok) { const j = await res.json(); return j.status === 1 ? j.product : null }
    if (res.status === 429 || res.status >= 500) { console.warn(`HTTP ${res.status} para ${ean}: reintento ${intento + 1}`); await espera(10000 * (intento + 1)); continue }
    throw Error(`HTTP ${res.status} para ${ean}`)
  }
  throw Error('Open Food Facts no responde: se para aquí (la caché ya guardada sirve)')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const D = JSON.parse(readFileSync(new URL('katalog/katalog.json', RAIZ), 'utf8'))
  const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {}
  const hoy = new Date().toISOString().slice(0, 10)
  const viejo = ean => cache[ean] === undefined || (cache[ean] === 0 && cache['_0']?.[ean] && (Date.parse(hoy) - Date.parse(cache['_0'][ean])) / 864e5 > 90)
  // Primero los productos que se venden en más enseignes (las fichas más útiles).
  const eans = [...new Map(D.productos.filter(p => /^\d{8}(\d{5})?$/.test(p[7] || '')).sort((a, b) => Object.keys(b[5]).length - Object.keys(a[5]).length).map(p => [p[7], 1])).keys()]
  const pendientes = eans.filter(viejo).slice(0, MAX)
  console.log(`EAN: ${eans.length} · en caché: ${eans.length - eans.filter(viejo).length} · a pedir ahora: ${pendientes.length}`)
  const guarda = () => writeFileSync(CACHE, JSON.stringify(cache))
  let hechos = 0, encontrados = 0
  for (const ean of pendientes) {
    const t0 = Date.now()
    const p = await pide(ean)
    const r = p ? resumen(p, hoy) : 0
    cache[ean] = r
    if (r === 0) (cache['_0'] ||= {})[ean] = hoy; else { encontrados++; if (cache['_0']) delete cache['_0'][ean] }
    if (++hechos % 50 === 0) { guarda(); console.log(hechos, 'pedidos,', encontrados, 'con datos') }
    await espera(Math.max(0, PAUSA - (Date.now() - t0)))
  }
  guarda()
  console.log(`Hecho: ${hechos} pedidos, ${encontrados} con datos.`)
}
