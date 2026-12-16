// Pruebas rápidas de la sección Guides (no importa katalog.mjs, que tarda minutos).
// Los artículos se crean aquí mismo (poradniki/articulos/ puede estar vacía).
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { markdownAHtml, parsearFrontmatter } from './markdown.mjs'
import { construirSeccion } from './poradniki.mjs'
import { crearBloques } from './poradniki-bloques.mjs'

// Markdown
const m = markdownAHtml('# T\n\n**a** *b* <script>x</script> [l](https://e.com)\n\n- x\n  - y\n\n| A | B |\n| - | -: |\n| 1 | 2 |\n\n> q\n\n<!-- c -->')
assert.match(m.html, /<h2 id="t">T<\/h2>/); assert.match(m.html, /<strong>a<\/strong> <em>b<\/em>/)
assert.ok(!m.html.includes('<script>')); assert.match(m.html, /rel="noopener nofollow"/); assert.match(m.html, /<ul><li>x\n<ul><li>y/)
assert.match(m.html, /<table class="kt">/); assert.match(m.html, /<blockquote>/); assert.ok(!m.html.includes('c --'))
assert.throws(() => markdownAHtml('[x](javascript:alert(1))'))
assert.throws(() => markdownAHtml('{{prix x}}'))
assert.deepEqual(parsearFrontmatter('---\na: "b"\nl: [x, y]\nz: true\n---\ncuerpo').datos, { a: 'b', l: ['x', 'y'], z: true })

// Bloques de datos con catálogo de mentira
const K = { fecha: '2026-12-13', cadenas: [{ n: 'Enseigne A' }, { n: 'Épicerie B' }], cats: [{ s: 'epicerie', n: 'Épicerie' }],
  basicos: [{ slug: 'lait', nombre: 'Lait', gen: 'du lait', unidad: 'l', cadenas: { 0: [200, 'L1', 200, 1], 1: [300, 'L2', 300, 0] } }],
  productos: [['Lait', '', 0, 0, 'l', { 0: [200, 200, 300, ''], 1: [300, 300, 300, ''] }]] }
const usos = { cadenas: new Set(), productos: new Set(), vivo: false }
const b = crearBloques({ K, home: '../', usos, rutaProducto: () => 'produits/x/', storePath: n => 'enseignes/' + n + '/' })
assert.match(b('prix lait'), /2,00\u00a0€\/l/); assert.match(b('classement'), /1 sur 1/); assert.match(b('promotions "Enseigne A"'), /−33\u00a0%/); assert.match(b('moins-cher epicerie-b'), /Aucun produit/)
assert.ok(usos.vivo && usos.productos.has('lait') && usos.cadenas.has('Enseigne A'))
assert.throws(() => b('prix nope')); assert.throws(() => b('foo'))

// Sección: los borradores no salen; RSS válido
const cuerpo = 'Un texte de démonstration assez long pour être un article valable. '.repeat(3)
const art = (slug, categoria, extra = {}) => ({ archivo: slug + '.md', cuerpo, datos: { titulo: 'Article ' + slug, slug, fecha: '2026-12-10', categoria,
  resumen: 'Un résumé de démonstration pour tester la section des guides et actualités.', etiquetas: ['Inflation'], ...extra } })
const raws = [art('premier-article', 'conseils-achat'), art('deuxieme-article', 'actualites'), art('brouillon-secret', 'enseignes', { borrador: true })]
const s = construirSeccion({ raws, hoy: '2026-12-13', K: null, existeImagen: n => existsSync('./poradniki/img/' + n) })
assert.equal(s.publicados.length, 2); assert.equal(s.borradores.length, 1)
const blob = JSON.stringify(s.pages) + s.feedXml + JSON.stringify(s.sitemap)
assert.ok(!blob.includes('brouillon-secret'))
assert.ok(s.pages.some(p => p.path === 'guides/premier-article/') && s.pages.some(p => p.path === 'guides/theme/inflation/'))
assert.match(s.feedXml, /<language>fr<\/language>/)
const etiquetas = [...s.feedXml.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)].filter(t => !t[0].startsWith('<?'))
const pila = []
for (const [, cierra, nombre, auto] of etiquetas) { if (auto) continue; if (cierra) assert.equal(pila.pop(), nombre); else pila.push(nombre) }
assert.equal(pila.length, 0); assert.match(s.feedXml, /<rss version="2.0"/)
assert.equal((s.feedXml.match(/<item>/g) || []).length, s.publicados.length)
for (const p of s.pages) { assert.ok(p.title.length <= 60, p.title); assert.ok(p.description.length <= 160, p.path); assert.ok(p.path.endsWith('/')) }
for (const p of s.pages.filter(p => p.ogType)) for (const [, j] of p.head.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(j)
// Con vista previa sí aparecen
const v = construirSeccion({ raws: raws.filter(r => r.datos.borrador !== true), hoy: '2026-12-13', K: null, existeImagen: () => true })
assert.equal(v.articulos.length, v.publicados.length)
// Slug repetido y programados
assert.throws(() => construirSeccion({ raws: [raws[0], raws[0]], hoy: '2026-12-13' }), /repetido/)
const fut = construirSeccion({ raws: raws.filter(r => r.datos.borrador !== true), hoy: '2020-01-01', K: null, existeImagen: () => true })
assert.equal(fut.publicados.length, 0)
console.log('test-poradniki (guides) OK:', s.pages.length, 'páginas,', s.publicados.length, 'publicados,', s.borradores.length, 'borradores')
