// «Bloques de datos vivos» de los artículos: {{prix lait-demi-ecreme}}, {{classement}}, {{promotions Lidl 8}}, {{moins-cher Lidl}}.
// Se rellenan al generar la web con los datos de katalog/katalog.json, así que un artículo que los usa se actualiza
// solo cada semana. Este módulo es PURO: recibe el catálogo por parámetro (no importa katalog.mjs) y por eso
// se puede probar con un catálogo de mentira. poradniki-sitio.mjs le pasa el real.
//
// Forma del catálogo K (la de katalog.json): {fecha:'AAAA-MM-DD', cadenas:[{n}], basicos:[{slug,nombre,gen,unidad,
// cadenas:{k:[precioPorUnidad,nombre,precio,propia]}}], productos:[[nombre,marca,cat,sub,unidad,{k:[precio,porUnidad,precioAntes,url]},...]]}
//
// Las funciones de cálculo repiten a propósito la lógica de sections.mjs (precios, resumenSieci, chainStats) para no
// depender de él; si cambias allí los criterios (p. ej. el 70 % del classement), cámbialos también aquí.
import { slugify } from './markdown.mjs'

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const eur = v => (v / 100).toFixed(2).replace('.', ',') + ' €'
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const fechaFr = iso => { const d = new Date(iso + 'T12:00:00'); return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + ' ' + d.getFullYear() }
const JEDN = { kg: 'kg', l: 'l', piece: 'pièce' }
const PAR = { l: 'au litre', kg: 'au kilo', piece: 'à la pièce' }
const LIMITE_MAX = 30

// Argumentos separados por espacios; se admiten comillas para nombres con espacios: {{promotions "Nom x" 5}}.
export const argumentos = s => (s.match(/"[^"]*"|\S+/g) || []).map(a => a.replace(/^"|"$/g, ''))

// ctx = { K, rutaProducto(p)→'produits/…/', storePath(nombre)→'enseignes/x/', brandIcon(nombre, home)→html, home, usos }
export function crearBloques(ctx) {
  const { K, home, usos } = ctx
  const icono = n => ctx.brandIcon ? ctx.brandIcon(n, home) : ''
  const enlaceEnseigne = n => `<a href="${home}${ctx.storePath ? ctx.storePath(n) : 'enseignes/'}">${icono(n)}${esc(n)}</a>`

  const nota = (enlace = '') => `<p class="note">Données du ${fechaFr(K.fecha)}, mises à jour chaque semaine. Les prix sont indicatifs et peuvent varier selon le magasin et la ville.${enlace ? ' ' + enlace : ''}</p>`
  const envoltura = (titulo, cuerpo, pie) => `<div class="pd-dane"><p class="pd-dane-t">${titulo}</p>${cuerpo}${pie}</div>`

  const cadenaPorNombre = nombre => {
    const k = K.cadenas.findIndex(c => slugify(c.n) === slugify(nombre))
    if (k < 0) throw Error(`Enseigne «${nombre}» no existe en el catálogo. Disponibles: ${K.cadenas.map(c => c.n).join(', ')}`)
    usos?.cadenas.add(K.cadenas[k].n)
    return k
  }
  const basico = slug => {
    const b = K.basicos.find(x => x.slug === slug)
    if (!b) throw Error(`Producto básico «${slug}» no existe. Disponibles: ${K.basicos.map(x => x.slug).join(', ')}`)
    usos?.productos.add(slug)
    return b
  }
  const filas = b => Object.entries(b.cadenas).map(([k, v]) => ({ k: +k, n: K.cadenas[k].n, porUnidad: v[0], nombre: v[1], precio: v[2], propia: v[3] === 1 }))
    .sort((a, c) => a.porUnidad - c.porUnidad || a.n.localeCompare(c.n, 'fr'))
  const limite = (txt, def) => {
    if (txt === undefined) return def
    const n = Number(txt)
    if (!Number.isInteger(n) || n < 1 || n > LIMITE_MAX) throw Error(`El número de filas debe ser un entero entre 1 y ${LIMITE_MAX} (hay «${txt}»)`)
    return n
  }
  const mayus = s => s[0].toUpperCase() + s.slice(1)

  // {{prix slug}} → tabla de cadenas para un producto; {{prix a b c}} → matriz producto × cadena (precio por unidad).
  function prix(args) {
    if (!args.length) throw Error('{{prix}} necesita al menos un producto básico, p. ej. {{prix lait-demi-ecreme}}')
    const bs = args.map(basico)
    if (bs.length === 1) {
      const b = bs[0], f = filas(b)
      if (f.length < 2) return envoltura(`Prix ${esc(b.gen)}`, '<p>Nous n’avons pas encore assez de prix pour comparer les enseignes sur ce produit.</p>', nota())
      const u = JEDN[b.unidad] || b.unidad
      const cuerpo = `<div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Enseigne</th><th scope="col">Produit</th><th scope="col">Prix</th><th scope="col">${mayus(PAR[b.unidad] || u)}</th><th scope="col">Écart</th></tr></thead><tbody>`
        + f.map((x, i) => `<tr><th scope="row">${enlaceEnseigne(x.n)}</th><td>${esc(x.nombre)}${x.propia ? '<small>marque de distributeur</small>' : ''}</td><td>${eur(x.precio)}</td><td${i === 0 ? ' class="kt-best"' : ''}>${eur(x.porUnidad)}/${u}</td><td>${i === 0 ? 'le moins cher' : '+' + Math.round((x.porUnidad / f[0].porUnidad - 1) * 100) + ' %'}</td></tr>`).join('')
        + '</tbody></table></div>'
      return envoltura(`Prix ${esc(b.gen)} selon l’enseigne`, cuerpo, nota(`<a href="${home}prix/${b.slug}/">En savoir plus sur le prix ${esc(b.gen)} →</a>`))
    }
    const usadas = [...new Set(bs.flatMap(b => Object.keys(b.cadenas).map(Number)))].sort((a, c) => a - c)
    const cuerpo = `<div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Produit (prix à l’unité)</th>${usadas.map(k => `<th scope="col">${icono(K.cadenas[k].n)}<span>${esc(K.cadenas[k].n)}</span></th>`).join('')}</tr></thead><tbody>`
      + bs.map(b => {
        const min = Math.min(...Object.values(b.cadenas).map(v => v[0]))
        return `<tr><th scope="row"><a href="${home}prix/${b.slug}/">${esc(b.nombre)}</a><small>${PAR[b.unidad] || b.unidad}</small></th>${usadas.map(k => {
          const v = b.cadenas[k]
          return v ? `<td${v[0] === min ? ' class="kt-best"' : ''}>${eur(v[0])}</td>` : '<td class="kt-no">–</td>'
        }).join('')}</tr>`
      }).join('') + '</tbody></table></div>'
    return envoltura('Comparaison des prix selon l’enseigne', cuerpo, nota('Le prix le plus bas est mis en évidence.'))
  }

  // {{classement}} (todos los básicos) o {{classement a b c}}: en cuántos productos cada cadena es la más barata.
  function classement(args) {
    const bs = (args.length ? args.map(basico) : K.basicos).filter(b => Object.keys(b.cadenas).length >= 2)
    if (!bs.length) throw Error('{{classement}} no tiene productos con precios en al menos dos enseignes')
    const datos = bs.map(b => ({ b, min: Math.min(...Object.values(b.cadenas).map(v => v[0])) }))
    const minimo = Math.ceil(bs.length * 0.7)
    const r = K.cadenas.map((c, k) => {
      const en = datos.filter(d => d.b.cadenas[k])
      return { n: c.n, con: en.length, najtansza: en.filter(d => d.b.cadenas[k][0] === d.min).length,
        sredniaPowyzej: en.length ? en.reduce((s, d) => s + (d.b.cadenas[k][0] / d.min - 1), 0) / en.length : 0 }
    }).filter(s => s.con >= minimo).sort((a, b) => b.najtansza - a.najtansza || a.sredniaPowyzej - b.sredniaPowyzej)
    if (!r.length) throw Error('{{classement}}: ninguna enseigne tiene precio para el 70 % de los productos')
    for (const s of r) usos?.cadenas.add(s.n)
    const cuerpo = `<div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">#</th><th scope="col">Enseigne</th><th scope="col">La moins chère pour</th><th scope="col">Plus chère en moyenne de</th></tr></thead><tbody>`
      + r.map((s, i) => `<tr><td>${i + 1}</td><th scope="row">${enlaceEnseigne(s.n)}</th><td${i === 0 ? ' class="kt-best"' : ''}>${s.najtansza} sur ${bs.length}</td><td>${Math.round(s.sredniaPowyzej * 100)} %</td></tr>`).join('')
      + '</tbody></table></div>'
    return envoltura(`Classement des enseignes : ${bs.length} produit${bs.length > 1 ? 's' : ''}`, cuerpo,
      nota('Nous comparons les prix au kilo, au litre ou à la pièce. Seules les enseignes avec un prix pour au moins 70 % des produits sont prises en compte.'))
  }

  const celdaProducto = p => `<th scope="row"><a href="${home}${ctx.rutaProducto(p)}">${esc(p[0])}</a>${p[1] && !p[0].includes(p[1]) ? `<small>${esc(p[1])}</small>` : ''}</th>`

  // {{promotions Enseigne [N]}} → las N mayores rebajas de la cadena (precio antes > precio ahora).
  function promotions(args) {
    if (!args.length) throw Error('{{promotions}} necesita una enseigne, p. ej. {{promotions Lidl 8}}')
    const k = cadenaPorNombre(args[0]), n = limite(args[1], 8), nombre = K.cadenas[k].n
    const lista = K.productos.filter(p => p[5][k] && p[5][k][2] > p[5][k][0])
      .map(p => ({ p, off: 1 - p[5][k][0] / p[5][k][2] }))
      .sort((a, b) => b.off - a.off || a.p[0].localeCompare(b.p[0], 'fr')).slice(0, n)
    const pie = nota(`<a href="${home}${ctx.storePath(nombre)}">Toutes les promotions : ${esc(nombre)} →</a>`)
    if (!lista.length) return envoltura(`Promotions : ${esc(nombre)}`, '<p>Nous n’avons pas de promotion de cette enseigne en ce moment.</p>', pie)
    const cuerpo = `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th><th scope="col">Prix</th><th scope="col">Réduction</th><th scope="col">Prix à l’unité</th></tr></thead><tbody>`
      + lista.map(({ p, off }) => { const v = p[5][k]; return `<tr>${celdaProducto(p)}<td><s>${eur(v[2])}</s>${eur(v[0])}</td><td class="kt-best">−${Math.round(off * 100)} %</td><td>${v[1] && p[4] ? `${eur(v[1])}/${JEDN[p[4]] || p[4]}` : '–'}</td></tr>` }).join('')
      + '</tbody></table></div>'
    return envoltura(`Les plus fortes promotions : ${esc(nombre)}`, cuerpo, pie)
  }

  // {{moins-cher Enseigne [N]}} → productos en que la cadena es estrictamente la más barata (con otra cadena para comparar).
  function moinsCher(args) {
    if (!args.length) throw Error('{{moins-cher}} necesita una enseigne, p. ej. {{moins-cher Lidl 8}}')
    const k = cadenaPorNombre(args[0]), n = limite(args[1], 8), nombre = K.cadenas[k].n
    const lista = K.productos.filter(p => p[5][k] && Object.keys(p[5]).length > 1).map(p => {
      const own = p[5][k][0]
      const rival = Object.entries(p[5]).filter(([j]) => +j !== k).map(([j, v]) => ({ j: +j, cena: v[0] })).sort((a, b) => a.cena - b.cena)[0]
      return { p, own, rival, save: rival.cena - own }
    }).filter(x => x.save > 0).sort((a, b) => b.save - a.save || a.p[0].localeCompare(b.p[0], 'fr')).slice(0, n)
    const pie = nota(`<a href="${home}${ctx.storePath(nombre)}">Les produits les moins chers : ${esc(nombre)} →</a>`)
    if (!lista.length) return envoltura(`Les moins chers : ${esc(nombre)}`, '<p>Aucun produit pour lequel cette enseigne est la moins chère en ce moment.</p>', pie)
    const cuerpo = `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th><th scope="col">${esc(nombre)}</th><th scope="col">Enseigne suivante la moins chère</th><th scope="col">Économie</th></tr></thead><tbody>`
      + lista.map(({ p, own, rival, save }) => `<tr>${celdaProducto(p)}<td class="kt-best">${eur(own)}</td><td>${esc(K.cadenas[rival.j].n)} : ${eur(rival.cena)}</td><td>${eur(save)} (${Math.round(save / rival.cena * 100)} %)</td></tr>`).join('')
      + '</tbody></table></div>'
    return envoltura(`Les produits pour lesquels ${esc(nombre)} est la moins chère`, cuerpo, pie)
  }

  const TABLA = { prix, classement, promotions, 'moins-cher': moinsCher }
  // contenido = lo que hay dentro de {{ }}: «prix lait-demi-ecreme», «promotions Lidl 8»…
  return contenido => {
    if (!K) throw Error('Bloques de datos: no hay catálogo (falta katalog/katalog.json)')
    const [nombre, ...args] = argumentos(contenido)
    const f = TABLA[nombre]
    if (!f) throw Error(`Bloque de datos desconocido «${nombre}». Disponibles: ${Object.keys(TABLA).join(', ')}`)
    if (usos) usos.vivo = true
    return f(args)
  }
}
export const NOMBRES_BLOQUES = ['prix', 'classement', 'promotions', 'moins-cher']
