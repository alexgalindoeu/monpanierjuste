// Portada (index.html) con datos reales de katalog/katalog.json. HTML estático: sin JS para el contenido.
// pages.mjs la envuelve con la misma cabecera y pie que el resto de páginas (frame, profundidad 0).
import { KATALOG as D, RUTA, ikona, JEDN, tiraLogos } from './katalog.mjs'
import { indiceBuscador } from './buscador.mjs'
import catalog from './data.js'
// Solo cadenas cuyas promociones salen de la propia cadena (no de apps de reparto, cuyo descuento puede ser de la app).
import { PROMO_PROPIA } from './sections-data.mjs'

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const NBSP = '\u00a0'
const eur = g => (g / 100).toFixed(2).replace('.', ',') + NBSP + '€'

// Productos básicos que se muestran primero en «Où c’est moins cher aujourd’hui» (slugs de BASICS).
const BASICOS = []
const FOTO_PEQUENA = ['w_360,h_360', 'w_240,h_240']

const logo = n => catalog.brandIcon(n, '')
const nombreProducto = p => p[0] + (p[1] && !p[0].toLowerCase().replace(/\s/g, '').includes(p[1].toLowerCase().replace(/\s/g, '')) ? ' ' + p[1] : '')
// Búsquedas populares bajo el buscador, con su icono (iconos/<nombre>.svg).
const CHIPS = [['lait', 'nabial-jaja-sery'], ['pain', 'pieczywo'], ['café', 'kawa-herbata'], ['bananes', 'owoce-i-warzywa'], ['chocolat', 'slodycze-i-przekaski']]
// Categorías de la compra diaria que se muestran en la portada (slugs del catálogo, en este orden).
const CATS_PORTADA = []

// Botón «+ Liste» (lo gestiona liste.js): el id es el mismo que en la ficha del producto.
function botonLista(p) {
  const n = nombreProducto(p)
  return `<button type="button" class="lst-add pt-add" data-dodaj data-id="${esc(RUTA.get(p).split('/').at(-2))}" data-n="${esc(n)}" aria-pressed="false" aria-label="Ajouter à la liste : ${esc(n)}">Liste</button>`
}

// Producto del catálogo que corresponde a la oferta más barata de un básico (misma cadena, mismo precio y nombre).
const plano = s => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
let porPrecio = null
function productoDe(k, nombre, precio) {
  if (!porPrecio) {
    porPrecio = new Map()
    for (const p of D.productos) for (const [c, v] of Object.entries(p[5])) {
      const clave = c + '|' + v[0]
      if (!porPrecio.has(clave)) porPrecio.set(clave, [])
      porPrecio.get(clave).push(p)
    }
  }
  const c = porPrecio.get(k + '|' + precio) || [], n = plano(nombre)
  return c.find(p => plano(p[0]) === n) || c.find(p => plano(p[0]).includes(n) || n.includes(plano(p[0]))) || null
}

function basicos() {
  const ok = D.basicos.filter(b => Object.keys(b.cadenas).length >= 3)
  const elegidos = BASICOS.map(s => ok.find(b => b.slug === s)).filter(Boolean)
  for (const b of ok.slice().sort((a, b) => Object.keys(b.cadenas).length - Object.keys(a.cadenas).length)) {
    if (elegidos.length >= 6) break
    if (!elegidos.includes(b)) elegidos.push(b)
  }
  return elegidos.slice(0, 6).map(b => {
    const filas = Object.entries(b.cadenas).sort((x, y) => x[1][0] - y[1][0])
    const [k, v] = filas[0]
    const u = JEDN[b.unidad] || b.unidad
    // Ahorro frente a la media por unidad de las cadenas que lo venden.
    const media = filas.reduce((s, f) => s + f[1][0], 0) / filas.length
    const pct = Math.round((media - v[0]) / media * 100)
    const ahorro = pct >= 1 ? `<b class="pt-ahorro">−${pct}${NBSP}%</b><span>vs moyenne</span>` : '<span>–</span>'
    const p = productoDe(k, v[1], v[2])
    return `<tr><th scope="row"><a href="prix/${b.slug}/">${esc(b.nombre)}</a></th><td class="pt-donde">${logo(D.cadenas[k].n)}<span>${esc(D.cadenas[k].n)}</span></td><td class="pt-precio"><b>${eur(v[0])}</b><span>/${u}</span></td><td class="pt-oszcz">${ahorro}</td><td class="pt-akcja">${p ? botonLista(p) : ''}</td></tr>`
  }).join('')
}

function promociones() {
  const cand = []
  for (const p of D.productos) {
    let mejor = null
    for (const [k, v] of Object.entries(p[5])) {
      const n = D.cadenas[k].n
      if (!PROMO_PROPIA.has(n) || !v[2] || v[2] <= v[0] || v[0] < 50) continue
      const pct = Math.round((v[2] - v[0]) / v[2] * 100)
      if (pct < 10 || pct > 70) continue
      if (!mejor || pct > mejor.pct) mejor = { p, n, nuevo: v[0], viejo: v[2], pct }
    }
    if (mejor) cand.push(mejor)
  }
  cand.sort((a, b) => b.pct - a.pct || (b.p[8] ? 1 : 0) - (a.p[8] ? 1 : 0))
  const porCadena = {}, out = []
  for (const c of cand) {
    if ((porCadena[c.n] || 0) >= 3) continue
    porCadena[c.n] = (porCadena[c.n] || 0) + 1
    out.push(c)
    if (out.length === 10) break
  }
  return out
}

// Observaciones del mismo EAN en tiendas diferentes. No son descuentos.
function ecarts() {
  const produits = D.productos.filter(p => p[8] && p[0].length <= 45 && Object.keys(p[5]).length > 1)
    .filter(p=>!/(bière|ipa\b|vin |rhum|vodka|whisky|champagne|alcool|cidre|chartreuse|ricard|pastis)/i.test(p[0]))
    .sort((a,b)=>Object.keys(b[5]).length-Object.keys(a[5]).length)
  const cartes = []
  for (const p of produits) {
    const prix = Object.entries(p[5]).sort((a,b)=>a[1][0]-b[1][0])
    const [k,v] = prix[0], haut = prix.at(-1)[1][0]
    if (v[0] === haut || haut > 1400 || haut > 1.8*v[0]) continue
    const n = D.cadenas[k].n
    cartes.push(`<li class="pt-oferta-li"><a class="pt-oferta" href="${RUTA.get(p)}"><span class="pt-foto"><img src="${esc(p[8])}" alt="" width="120" height="120" loading="lazy" decoding="async" onerror="this.remove()"></span><span class="pt-nombre">${esc(nombreProducto(p))}</span><span class="pt-siec">${logo(n)}<span>${esc(n)} · ${esc(v[5])}</span></span><span class="pt-cena"><b>${eur(v[0])}</b> à ${eur(haut)}</span></a>${botonLista(p)}</li>`)
    if (cartes.length === 8) break
  }
  return cartes.join('')
}

function tarjeta(c) {
  const p = c.p
  const foto = p[8]
    ? `<img src="${esc(p[8].replace(...FOTO_PEQUENA))}" alt="" width="120" height="120" loading="lazy" decoding="async" onerror="this.remove()">`
    : ikona('', D.cats[p[2]].s, 56)
  return `<li class="pt-oferta-li"><a class="pt-oferta" href="${RUTA.get(p)}"><span class="pt-foto">${foto}<b class="pt-pct">−${c.pct}${NBSP}%</b></span><span class="pt-nombre">${esc(nombreProducto(p))}</span><span class="pt-siec">${logo(c.n)}<span>${esc(c.n)}</span></span><span class="pt-cena"><b>${eur(c.nuevo)}</b><s>${eur(c.viejo)}</s></span></a>${botonLista(p)}</li>`
}

function marcas() {
  const filas = []
  const usadas = new Set()
  for (const m of D.marki) {
    const e = Object.entries(m.cadenas).sort((a, b) => a[1][0] - b[1][0])
    if (e.length < 4 || !e[0][1][3]) continue
    const n = D.cadenas[e[0][0]].n
    if (usadas.has(n) && filas.length < 3) continue
    usadas.add(n)
    filas.push(`<li><a href="prix/${m.slug}/"><span class="pt-m-nombre">${esc(m.nombre)}</span><span class="pt-m-donde">le moins cher : ${logo(n)}<span>${esc(n)}</span></span><span class="pt-m-precio"><b>${eur(e[0][1][0])}</b><span>/${JEDN[m.unidad] || m.unidad}</span></span></a></li>`)
    if (filas.length === 4) break
  }
  return filas.join('')
}

export function contenidoPortada() {
  if (!D) throw Error('Falta katalog/katalog.json: no se puede generar la portada')
  const nSieci = D.cadenas.length
  const total = Math.round(D.productos.length / 5000) * 5000
  const totalTxt = total.toLocaleString('fr-FR').replace(/\s/g, NBSP)
  const todas = D.cats.map(c => ({ c, n: D.productos.filter(p => D.cats[p[2]] === c).length }))
  // En la portada solo las categorías de la compra diaria (en este orden); si no hay lista, las primeras diez.
  const cats = CATS_PORTADA.length ? CATS_PORTADA.map(s => todas.find(x => x.c.s === s)).filter(Boolean) : todas.slice(0, 10)
  const title = 'On achète quoi ? – comparateur de prix des supermarchés'
  const description = nSieci ? `Comparez les prix dans ${nSieci} enseigne${nSieci > 1 ? 's' : ''}, dont ${D.cadenas.map(c => c.n).slice(0, 4).join(', ')}. Recherchez un produit et voyez où il est le moins cher.` : 'Comparez les prix des supermarchés : recherchez un produit et voyez dans quelle enseigne il est le moins cher.'
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'On achète quoi ?', inLanguage: 'fr',
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: 'recherche/?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } }
  const head = `<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<', '\\u003c')}</script><script defer src="accueil.js"></script><script defer src="liste.js"></script>`
  const promo = promociones()
  const echantillon = D.source && !promo.length ? ecarts() : ''
  const marc = marcas()
  const filasBasicos = basicos()
  const html = `<section class="pt-hero" aria-labelledby="pt-h1">
  <h1 id="pt-h1">${nSieci ? `Comparez les prix dans ${nSieci}${NBSP}enseigne${nSieci > 1 ? 's' : ''}` : 'Comparez les prix des supermarchés'}</h1>
  <form class="szk-form pt-szukaj" role="search" data-indeks="recherche/index.txt?v=${indiceBuscador().version}" action="recherche/" method="get">
   <label class="szk-sr" for="pt-q">Nom ou marque du produit</label>
   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>
   <input id="pt-q" name="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ex. lait, café en grains, beurre">
   <button type="submit" class="szk-go">Rechercher</button>
  </form>
  <p class="pt-chips"><span>Populaires :</span>${CHIPS.map(([q, ico]) => `<a href="recherche/?q=${encodeURIComponent(q)}"><img src="iconos/${ico}.svg" width="22" height="22" alt="">${esc(q)}</a>`).join('')}</p>
  ${total ? `<p class="pt-ufamy">${totalTxt}${NBSP}produits · ${D.productos.filter(p=>Object.keys(p[5]).length>1).length} dans plusieurs enseignes · <a href="prix/">Voir les écarts →</a></p>` : '<p class="pt-ufamy">Catalogue en préparation · <a href="liste/">Créer ma liste de courses →</a></p>'}
  <p class="pt-strefa" id="pt-strefa"><a href="zone/">Choisir votre département</a></p>
 </section>
 ${tiraLogos('')}
 ${filasBasicos ? `<section class="pt-bloque" aria-labelledby="pt-h-tanio">
  <div class="pt-cab"><h2 id="pt-h-tanio">Où c’est moins cher aujourd’hui</h2><a href="prix/">Tous les produits de base →</a></div>
  <table class="pt-tabla"><thead><tr><th scope="col">Produit</th><th scope="col">Le moins cher chez</th><th scope="col">Prix à l’unité</th><th scope="col">Économie</th><th scope="col"><span class="szk-sr">Liste de courses</span></th></tr></thead><tbody>${filasBasicos}</tbody></table>
 </section>` : ''}
 ${echantillon ? `<section class="pt-bloque" aria-labelledby="pt-h-ecarts">
  <div class="pt-cab"><h2 id="pt-h-ecarts">Un produit, plusieurs prix</h2><a href="prix/">Comparer les prix →</a></div>
  <p class="pt-lede">Du ${D.desde.split('-').reverse().join('/')} au ${D.fecha.split('-').reverse().join('/')}. Le magasin indiqué correspond au prix le plus bas relevé.</p>
  <ul class="pt-fila pt-ofertas">${echantillon}</ul>
 </section>` : ''}
 ${promo.length ? `<section class="pt-bloque" aria-labelledby="pt-h-promo">
  <div class="pt-cab"><h2 id="pt-h-promo">Promotions de la semaine</h2><a href="produits/">Catalogue des produits →</a></div>
  <ul class="pt-fila pt-ofertas">${promo.map(tarjeta).join('')}</ul>
 </section>` : ''}
 ${cats.length ? `<section class="pt-bloque" aria-labelledby="pt-h-kat">
  <div class="pt-cab"><h2 id="pt-h-kat">Catégories</h2><a href="produits/">Tout le catalogue →</a></div>
  <ul class="pt-fila pt-cats">${cats.map(({ c, n }) => `<li><a href="produits/${c.s}/">${ikona('', c.s, 32)}<span class="pt-cat-n">${esc(c.n)}</span><span class="pt-cat-c">${n.toLocaleString('fr-FR')}</span></a></li>`).join('')}</ul>
  <p class="pt-mas"><a class="pt-mas-btn" href="produits/">Voir toutes les catégories (${todas.length})</a></p>
 </section>` : ''}
 ${marc ? `<section class="pt-bloque" aria-labelledby="pt-h-marki">
  <div class="pt-cab"><h2 id="pt-h-marki">Marques de distributeur</h2><a href="prix/marques-distributeur/">Comparaison des marques de distributeur →</a></div>
  <p class="pt-lede">Les produits des marques de distributeur sont souvent bien moins chers que leurs équivalents de grande marque. Voyez où les acheter au meilleur prix.</p>
  <ul class="pt-marki">${marc}</ul>
 </section>` : ''}
 <section class="pt-bloque pt-jak" aria-labelledby="pt-h-jak">
  <div class="pt-cab"><h2 id="pt-h-jak">Comment ça marche</h2><a href="comment-ca-marche/">En savoir plus →</a></div>
  <ol class="pt-kroki">
   ${total ? `<li><b>Nous comparons les relevés locaux</b><span>Nous mettons côte à côte les prix des mêmes produits dans plusieurs enseignes pour que vous voyiez tout de suite où c’est moins cher.</span></li>
   <li><b>Vérifiez la date et la ville</b><span>Les relevés Open Prices sont ponctuels. Chaque fiche précise le magasin et la date.</span></li>
   <li><b>Gardez en tête les écarts</b><span>Les prix sont indicatifs et peuvent varier selon le magasin et la ville.</span></li>` : `<li><b>Préparez votre liste</b><span>Ajoutez vos articles un par un ou collez une liste complète.</span></li>
   <li><b>Partagez vos courses</b><span>Envoyez une copie par lien, sans créer de compte.</span></li>
   <li><b>En magasin</b><span>Activez le mode courses et cochez vos achats au fil des rayons.</span></li>`}
  </ol>
 </section>`
  return { title, description, head, html, realne: true, section: 'start', portada: true }
}
