// Pruebas de las marcas de distribuidor (marques.mjs) con productos de mentira: node test-marques.mjs
import assert from 'node:assert/strict'
import { familiaDe, tipoDe, compararMarques, resumenMarques } from './marques.mjs'
let n = 0; const t = (titulo, fn) => { fn(); n++; console.log('ok', titulo) }

t('una marca solo es propia en las cadenas de su grupo', () => {
  assert.equal(familiaDe('Delisse Lait demi écrémé', 'E.Leclerc')?.n, 'E.Leclerc')
  assert.equal(familiaDe('Delisse Lait demi écrémé', 'Spar'), null)
  assert.equal(familiaDe('Tous Les Jours Ketchup nature', 'Vival')?.n, 'Casino')
  assert.equal(familiaDe('Président Beurre doux', 'E.Leclerc'), null)
})

t('tipo de producto sin la marca, sin bio y sin falsos amigos', () => {
  const f = familiaDe('Auchan Beurre doux', 'Chronodrive')
  assert.equal(tipoDe('Auchan Beurre doux', f)?.slug, 'beurre-doux')
  assert.equal(tipoDe('Auchan Haricots beurre extra fins', f), null)
  assert.equal(tipoDe('Auchan Purée de pomme de terre', f), null)
  assert.equal(tipoDe('Auchan Lait demi-écrémé bio', f), null)
})

t('el más barato por unidad de cada grupo; precios absurdos fuera', () => {
  const D = { cadenas: [{ n: 'E.Leclerc' }, { n: 'Chronodrive' }, { n: 'Spar' }], productos: [
    ['Delisse Lait demi écrémé', '1 l', 0, 0, 'l', { 0: [99, 99] }, 'a'],
    ['Delisse Lait demi-écrémé 6 × 1 l', '', 0, 0, 'l', { 0: [540, 90] }, 'b'],
    ['Auchan Lait demi-écrémé', '1 l', 0, 0, 'l', { 1: [85, 85] }, 'c'],
    ['Auchan Lait demi-écrémé (error)', '1 l', 0, 0, 'l', { 1: [5, 5] }, 'd'],
    ['Lactel Lait demi-écrémé', '1 l', 0, 0, 'l', { 2: [70, 70] }, 'e'],
  ] }
  const tabla = compararMarques(D)
  assert.equal(tabla.length, 1)
  assert.equal(tabla[0].fam['E.Leclerc'].jedn, 90)
  assert.equal(tabla[0].fam.Auchan.jedn, 85)
  assert.equal(tabla[0].fam.Casino, undefined) // Lactel es marca nacional
  const { r } = resumenMarques(tabla)
  assert.equal(r.Auchan.gana, 1)
  assert.equal(r['E.Leclerc'].ecart, 6)
})

console.log(n, 'pruebas')
