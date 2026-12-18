// Índice del buscador (recherche/): se genera en cada publicación a partir de katalog/katalog.json.
// Dos ficheros con extensión .txt (contenido JSON; así test-pages sigue sin admitir .json en dist):
//  - recherche/index.txt: columnas paralelas, ordenadas por nº de cadenas (desc) y nombre.
//  - recherche/photos.txt: sufijos de foto alineados con el índice; se pide aparte, después de pintar los resultados.
import { createHash } from 'node:crypto'
import { KATALOG as D, RUTA } from './katalog.mjs'
import catalog from './data.js'

// Prefijo común de las URL de foto (se guarda solo el resto). Vacío = se guarda la URL entera.
// Si las fotos pasan por un CDN con tamaño en la URL (p. ej. «w_360,h_360»), FOTO_MINI lo cambia por la miniatura.
const FOTO_PREFIJO = ''
const FOTO_MINI = ['w_360,h_360', 'w_96,h_96']

let cache = null
export function indiceBuscador() {
  if (cache) return cache
  if (!D) return (cache = { indeks: '{}', fotos: '[]', version: '0', total: 0, cadenas: [] })
  const orden = D.productos
    .map((p, i) => i)
    .sort((a, b) => {
      const pa = D.productos[a], pb = D.productos[b]
      return Object.keys(pb[5]).length - Object.keys(pa[5]).length || pa[0].localeCompare(pb[0], 'fr') || a - b
    })
  const n = [], t = [], k = [], r = [], p = [], f = [], dep = [], local = [], direct = []
  const slugify = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  for (const i of orden) {
    const x = D.productos[i]
    const ruta = RUTA.get(x)
    const [, cs, ss, seg] = /^produits\/([^/]+)\/([^/]+)\/([^/]+)\/$/.exec(ruta)
    // La ficha es <slug del nombre>-<sufijo>: solo se guarda el sufijo (el cliente reconstruye el slug).
    const slug = slugify(x[0]).slice(0, 60).replace(/-$/, '')
    if (D.cats[x[2]].s !== cs || D.cats[x[2]].subs[x[3]].s !== ss) throw Error('Ruta inesperada: ' + ruta)
    // El tamaño se omite si ya aparece en el nombre.
    const sinEsp = s => s.toLowerCase().replace(/\s/g, '')
    n.push(x[0]); t.push(!x[1] || sinEsp(x[0]).includes(sinEsp(x[1])) ? '' : x[1])
    k.push(x[2] * 32 + x[3])
    r.push(seg.startsWith(slug + '-') ? seg.slice(slug.length + 1) : '=' + seg)
    // Un entero por cadena: precio en céntimos * 256 + índice de cadena.
    direct.push(x[11] ? 1 : x[13] ? 2 : 0) // 0 = relevés Open Prices; 1 = web de una enseña; 2 = ficha compartida con precios oficiales
    local.push((x[9]||Object.entries(x[5])).map(([c,v])=>[v[8],v[0]*256+Number(c),v[6]]))
    dep.push(Object.entries(x[5]).some(([,v])=>v[8])?Object.fromEntries(Object.entries(x[5]).filter(([,v])=>v[8]).map(([c,v])=>[c,v[8]])):0)
    p.push(Object.entries(x[5]).map(([c, v]) => v[0] * 256 + Number(c)).sort((a, b) => a - b))
    f.push(x[8] && x[8].startsWith(FOTO_PREFIJO) ? x[8].slice(FOTO_PREFIJO.length) : '')
  }
  const cadenas = D.cadenas.map(c => c.n)
  const indeks = JSON.stringify({
    magasins:D.magasins, fecha: D.fecha, u: FOTO_PREFIJO.replace(...FOTO_MINI),
    c: cadenas, l: cadenas.map(c => catalog.brandFiles[c] || ''),
    k: D.cats.map(c => [c.s, c.subs.map(s => s.s)]),
    n, t, kk: k, r, p, dep, local, direct
  })
  const fotos = JSON.stringify(f)
  const version = createHash('sha1').update(indeks).update(fotos).digest('hex').slice(0, 8)
  return (cache = { indeks, fotos, version, total: n.length, cadenas })
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Página recherche/: la registra pages.mjs (frame() añade cabecera y pie). Rutas relativas a recherche/ (un nivel).
export function paginaBuscador() {
  if (!D) return null
  const { version, total, cadenas } = indiceBuscador()
  const home = '../'
  const pills = cadenas.map((c, i) => `<button type="button" class="szk-pill" data-c="${i}" aria-pressed="false">${catalog.brandFiles[c] ? `<img src="${home}brands/${catalog.brandFiles[c]}" alt="" width="18" height="18">` : ''}${esc(c)}</button>`).join('')
  const html = `<h1>Rechercher un produit</h1>
  <p class="lede">${total ? `Saisissez un nom ou une marque et comparez les prix dans ${cadenas.length} enseigne${cadenas.length > 1 ? 's' : ''}. La base compte ${total.toLocaleString('fr-FR')} produits issus de vrais relevés de prix.` : 'Saisissez un nom ou une marque et comparez les prix. La base de produits est en cours de préparation.'}</p>
  <div class="szk" id="szk" data-indeks="${home}recherche/index.txt?v=${version}" data-fotos="${home}recherche/photos.txt?v=${version}" data-home="${home}">
   <form class="szk-form" id="szk-form" role="search" action="./" method="get">
    <label class="szk-sr" for="szk-q">Nom ou marque du produit</label>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>
    <input id="szk-q" name="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ex. lait, café en grains, beurre" role="combobox" aria-expanded="false" aria-controls="szk-sug" aria-autocomplete="list" aria-haspopup="listbox">
    <button type="submit" class="szk-go">Rechercher</button>
    <ul id="szk-sug" class="szk-sug" role="listbox" aria-label="Suggestions" hidden></ul>
   </form>
   ${pills ? `<div class="szk-pills" role="group" aria-label="Afficher uniquement les produits disponibles dans l’enseigne">${pills}</div>` : ''}
   <p class="szk-status" id="szk-status" role="status" aria-live="polite"></p>
   <ol class="szk-list" id="szk-list"></ol>
   <button type="button" class="szk-more" id="szk-more" hidden>Afficher plus</button>
   <noscript><p class="note">La recherche nécessite JavaScript. Vous trouverez aussi les produits dans le <a href="${home}produits/">catalogue</a>.</p></noscript>
  </div>`
  return {
    path: 'recherche/', title: 'Rechercher un produit et comparer les prix', section: 'recherche', realne: true,
    description: total ? `Moteur de recherche de ${total.toLocaleString('fr-FR')} produits avec leur prix dans ${cadenas.length} enseignes. Saisissez un nom ou une marque et comparez les prix.` : 'Recherchez un produit par nom ou par marque et comparez son prix dans les supermarchés.',
    head: '<script defer src="../liste.js"></script><script defer src="../recherche.js"></script>',
    html
  }
}
