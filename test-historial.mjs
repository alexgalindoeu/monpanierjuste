// Pruebas del historial de precios (historial.mjs) con un catálogo de mentira: node test-historial.mjs
import assert from 'node:assert/strict'
import { vacio, foto, series, grafico, historialFicha, cantidad, indicePanier, reduflation } from './historial.mjs'
let n = 0; const t = (titulo, fn) => { fn(); n++; console.log('ok', titulo) }

// Producto: [nombre, formato, cat, sub, unidad, {cadena: [precio, precio por unidad, …]}, id, …]
const prod = (id, precios, unidad = 'kg') => ['P ' + id, '', 0, 0, unidad, precios, id, '', '', [], false]
const cat = (fecha, productos) => ({ fecha, cadenas: [{ n: 'A' }, { n: 'B' }], productos })

t('cantidad del envase a partir del precio por unidad', () => {
  assert.equal(cantidad(prod('x', { 0: [250, 1000] })), 250)
  assert.equal(cantidad(prod('x', { 0: [300, 100] }, 'piece')), 3)
  assert.equal(cantidad(prod('x', { 0: [300, 0] })), null)
})

t('una foto por mes; repetir el mes la sustituye', () => {
  let h = foto(vacio(), cat('2026-12-01', [prod('a', { 0: [100, 1000], 1: [120, 1200] })]))
  h = foto(h, cat('2026-12-20', [prod('a', { 0: [110, 1100] })]))
  assert.deepEqual(h.meses, ['2026-12'])
  assert.deepEqual(h.p.a.c, { 0: [110] }) // B ya no vende el producto ese mes
  h = foto(h, cat('2027-01-05', [prod('a', { 0: [115, 1150] }), prod('b', { 1: [90, 900] })]))
  assert.deepEqual(h.meses, ['2026-12', '2027-01'])
  assert.deepEqual(h.p.a.c[0], [110, 115])
  assert.deepEqual(h.p.b.c[1], [null, 90])
  assert.throws(() => foto(h, cat('2026-11-30', [])))
})

t('series y gráfico solo con al menos dos meses', () => {
  let h = foto(vacio(), cat('2026-12-01', [prod('a', { 0: [100, 1000] })]))
  assert.equal(historialFicha(h, 'a'), '')
  h = foto(h, cat('2027-01-01', [prod('a', { 0: [105, 1050] })]))
  assert.equal(series(h, 'a').length, 1)
  const html = historialFicha(h, 'a')
  assert.match(html, /<svg class="hist-svg"/)
  assert.match(html, /polyline/)
  assert.match(html, /1,05\u00a0€/) // tabla accesible con los mismos datos
  assert.equal(grafico([{ nombre: 'x', puntos: [[0, 1]] }], ['a']), '')
})

t('índice encadenado del panier (mismo envase, misma enseigne)', () => {
  let h = foto(vacio(), cat('2026-12-01', [prod('a', { 0: [100, 1000] }), prod('b', { 0: [200, 1000] }), prod('c', { 1: [50, 500] })]))
  h = foto(h, cat('2027-01-01', [prod('a', { 0: [110, 1100] }), prod('b', { 0: [220, 1100] }), prod('c', { 1: [500, 5000] })]))
  const i = indicePanier(h, { min: 2 })
  assert.deepEqual(i.valores, [100, 110]) // c (×10) se descarta como error
  assert.equal(i.pares[1], 2)
  assert.deepEqual(indicePanier(h).valores, [100, null]) // con pocos productos no se publica
  assert.deepEqual(indicePanier(h, { cadena: 'B', min: 1 }).valores, [100, null])
})

t('réduflation: el envase encoge y el precio por unidad sube', () => {
  let h = foto(vacio(), cat('2026-12-01', [prod('a', { 0: [200, 400] }), prod('b', { 0: [100, 1000] })])) // a: 500 g
  h = foto(h, cat('2027-01-01', [prod('a', { 0: [200, 444.44] }), prod('b', { 0: [90, 1000] })])) // a: 450 g al mismo precio
  const r = reduflation(h)
  assert.equal(r.length, 1)
  assert.equal(r[0].id, 'a'); assert.equal(r[0].q0, 500); assert.equal(r[0].q1, 450)
  assert.equal(r[0].alza, 11.1)
})

console.log(n, 'pruebas')
