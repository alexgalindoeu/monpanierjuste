import {GAZETKI,historique} from './gazetki.mjs'
// Secciones «Enseignes» y «Prix» de la web francesa.
// Cada página se devuelve como {path, title, html, extra}; pages.mjs la envuelve con frame().
// Las dos usan los precios reales de katalog/katalog.json: «Enseignes» el catálogo completo por cadena;
// «Prix» los productos básicos (campo basicos), con el más barato por cadena y los envases más baratos.
import catalog from './data.js'
import { CHAINS, BASICS, lokal } from './sections-data.mjs'
import { imgIlustracion } from './ilustraciones.mjs'
import { katalogPages, KATALOG_COUNT, tiraLogos, KATALOG, RUTA, JEDN, miniatura } from './katalog.mjs'
const { storePath, brandIcon } = catalog

const CAT_SLUGS = ['fruits-legumes', 'cremerie-oeufs', 'epicerie', 'boissons', 'maison']
const CATS = ['Fruits et légumes', 'Crémerie et œufs', 'Épicerie', 'Boissons', 'Entretien et maison']
const CAT_ICONS = ['owoce-i-warzywa', 'nabial-jaja-sery', 'spizarnia', 'napoje', 'chemia-dom']
const icono = (home, nombre) => `<img class="ico" src="${home}iconos/${nombre}.svg" width="20" height="20" alt="">`
const PAR = { l: 'au litre', kg: 'au kilo', piece: 'à la pièce' }
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const eur = v => (v / 100).toFixed(2).replace('.', ',') + '\u00a0€'
// En francés, 0 y 1 van en singular.
const plural = (n, one, many) => n <= 1 ? one : many
const count = (n, one, many) => n.toLocaleString('fr-FR') + ' ' + plural(n, one, many)
const ld = data => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`
const dateText = iso => { const d = new Date(iso + 'T12:00:00'); return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() }
const listaY = xs => xs.join(', ').replace(/, ([^,]*)$/, ' et $1')

// ---------- Componentes ----------
function faq(items) {
  return {
    html: `<section class="faq">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`,
    ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) }
  }
}

// ---------- Enseignes (datos reales de katalog/katalog.json) ----------
// Para cada cadena: productos con precio, productos que también vende otra cadena, promociones
// (precio habitual mayor que el actual) y productos en los que esta cadena es la más barata.
const LIMITE = 30

function chainStats(k) {
  const K = KATALOG
  const mine = K.productos.filter(p => p[5][k])
  const shared = mine.filter(p => Object.keys(p[5]).length > 1)
  const promos = mine.filter(p => p[5][k][2] > p[5][k][0])
    .map(p => ({ p, off: 1 - p[5][k][0] / p[5][k][2] }))
    .sort((a, b) => b.off - a.off || a.p[0].localeCompare(b.p[0], 'fr'))
  const cheapest = shared.map(p => {
    const own = p[5][k][0]
    const rival = Object.entries(p[5]).filter(([j]) => +j !== k).map(([j, v]) => ({ j: +j, cena: v[0] })).sort((a, b) => a.cena - b.cena)[0]
    return { p, own, rival, save: rival.cena - own }
  }).filter(x => x.save > 0).sort((a, b) => b.save - a.save || a.p[0].localeCompare(b.p[0], 'fr'))
  const perCat = K.cats.map((c, i) => ({ c, n: mine.filter(p => p[2] === i).length })).filter(x => x.n)
  return { mine, shared, promos, cheapest, perCat }
}

// Nota común: los precios son orientativos (no se dice de dónde salen).
function sourceNote() {
  return 'Les prix sont indicatifs et peuvent varier selon le magasin et la ville. Vérifiez le prix en magasin.'
}

// Celda de producto como en las tablas del catálogo: miniatura, enlace a la ficha y tamaño.
function productCell(p, home) {
  return `<th scope="row" class="kt-has-img"><div class="kt-thc">${miniatura(p, home)}<a href="${home}${RUTA.get(p)}">${esc(p[0])}</a>${p[1] ? `<small>${esc(p[1])}</small>` : ''}</div></th>`
}
const perUnitCell = (p, v) => v[1] && p[4] ? `${eur(v[1])}/${JEDN[p[4]] || p[4]}` : '–'

function storePages() {
  const pages = []
  const crumbsHub = [['Enseignes', 'enseignes/']]
  const K = KATALOG
  const chains = K ? K.cadenas.map((c, k) => ({ k, n: c.n, info: CHAINS[c.n] || { kind: 'Enseigne', about: '' }, loc: lokal(c.n), path: storePath(c.n), st: chainStats(k) }))
    .sort((a, b) => b.st.mine.length - a.st.mine.length) : []
  const fecha = K ? dateText(K.fecha) : ''
  const strip = (home, current) => `<nav class="chain-strip" aria-label="Enseignes">${chains.map(x => `<a href="${home}${x.path}"${x === current ? ' aria-current="page"' : ''}>${brandIcon(x.n, home)}${esc(x.n)}</a>`).join('')}</nav>`

  // Hub
  {
    const home = '../'
    const cards = chains.map(x => `<article class="chain-card" id="${x.path.split('/')[1]}"><h3><a href="${home}${x.path}">${brandIcon(x.n, home)}${esc(x.n)}</a></h3>
      <p class="chain-kind">${x.info.kind}</p>${x.info.about ? `<p>${x.info.about}</p>` : ''}
      <p class="chain-stats">${count(x.st.mine.length, 'produit', 'produits')} avec un prix · ${x.st.shared.length ? `${count(x.st.shared.length, 'produit', 'produits')} aussi dans d’autres enseignes` : 'pas encore d’équivalent dans d’autres enseignes'}${x.st.cheapest.length ? ` · la moins chère pour ${count(x.st.cheapest.length, 'produit', 'produits')}` : ''}${x.st.promos.length ? ` · ${count(x.st.promos.length, 'promotion', 'promotions')}` : ''}</p>
      <p class="chain-links"><a href="${home}${x.path}">Prix et promotions ${x.loc} →</a></p></article>`).join('')
    const q = faq([
      ['Quelles enseignes comparez-vous ?', chains.length ? `${listaY(chains.map(x => x.n))}. Nous ajouterons d’autres enseignes dès que nous aurons des prix fiables et publics.` : 'Nous ajoutons les enseignes au fur et à mesure que nous disposons de prix fiables et publics.'],
      ['Les prix sont-ils exacts ?', 'Les prix sont indicatifs et peuvent varier selon le magasin et la ville. Nous les mettons à jour chaque semaine ; le prix exact se vérifie toujours en magasin.'],
      ['Pourquoi certaines enseignes ont-elles peu de produits ?', 'Nous affichons uniquement les produits dont le prix est publié sur des pages accessibles à tous. Certaines enseignes ne publient en ligne qu’une partie de leur offre.'],
      ['Comment reconnaissez-vous le même produit d’une enseigne à l’autre ?', 'Grâce au code-barres (EAN). Sans code-barres, les prix restent séparés par enseigne. Nous comparons ainsi exactement le même produit, et non un produit similaire.']
    ])
    pages.push({ path: 'enseignes/', title: 'Les enseignes que nous comparons', section: 'enseignes', realne: true,
      description: chains.length ? `Prix et promotions dans ${count(chains.length, 'enseigne', 'enseignes')}, dont ${chains.slice(0, 4).map(x => x.n).join(', ')}. Trouvez où c’est le moins cher.` : 'Les enseignes de supermarchés que nous comparons : prix, promotions et produits les moins chers.',
      head: ld(q.ld),
      html: `<div class="shop-layout"><aside class="shop-side chain-side"><nav aria-label="Enseignes"><h2>Enseignes <span>${chains.length}</span></h2>${chains.map(x => `<a href="${home}${x.path}">${brandIcon(x.n, home)}${esc(x.n)}</a>`).join('')}</nav></aside><div>
      <h1>Les enseignes que nous comparons</h1>
      <p class="lede">${chains.length ? `Prix de ${count(chains.length, 'enseigne', 'enseignes')}, dernier relevé le ${fecha}. ` : 'Les premières enseignes arrivent bientôt. '}Les prix sont indicatifs et peuvent varier selon le magasin et la ville.</p>
      <nav class="section-links" aria-label="Sur cette page"><a href="#enseignes">Enseignes</a><a href="${home}produits/">Catalogue des produits</a><a href="${home}prix/marques-distributeur/">Marques de distributeur</a></nav>
      <h2 id="enseignes">Les enseignes et leurs prix</h2>${cards ? `<div class="chain-cards">${cards}</div>` : '<p>Aucune enseigne pour l’instant.</p>'}
      <h2>Questions sur les enseignes</h2>${q.html}</div></div>` })
  }

  // Página de cada cadena
  for (const x of chains) {
    const home = '../../', { k, n, info, st, loc } = x, N = esc(n)
    const promos = st.promos.slice(0, LIMITE), cheapest = st.cheapest.slice(0, LIMITE)
    const promoTable = `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th><th scope="col">Prix</th><th scope="col">Réduction</th><th scope="col">Prix à l’unité</th></tr></thead><tbody>${promos.map(({ p, off }) => {
      const v = p[5][k]
      return `<tr>${productCell(p, home)}<td><s>${eur(v[2])}</s>${eur(v[0])}</td><td class="kt-best">−${Math.round(off * 100)}\u00a0%</td><td>${perUnitCell(p, v)}</td></tr>`
    }).join('')}</tbody></table></div>`
    const cheapTable = `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th><th scope="col">${brandIcon(n, home)}<span>${N}</span></th><th scope="col">Enseigne suivante la moins chère</th><th scope="col">Économie</th></tr></thead><tbody>${cheapest.map(({ p, own, rival, save }) =>
      `<tr>${productCell(p, home)}<td class="kt-best">${eur(own)}</td><td>${brandIcon(K.cadenas[rival.j].n, home)}${esc(K.cadenas[rival.j].n)} : ${eur(rival.cena)}</td><td>${eur(save)} (${Math.round(save / rival.cena * 100)}\u00a0%)</td></tr>`).join('')}</tbody></table></div>`
    const q = faq([
      [`Les prix ${loc} sont-ils les mêmes dans tous les magasins ?`, 'Pas toujours. Les prix peuvent varier d’un magasin à l’autre de la même enseigne et d’une ville à l’autre. Le prix exact se vérifie en magasin.'],
      ['Tenez-vous compte des prix avec carte de fidélité ou coupons ?', 'Non. Nous retenons le prix d’un seul article, sans carte ni coupon. Certaines remises peuvent ne pas être renseignées.']
    ])
    pages.push({ path: x.path, title: `${n} : prix et promotions`, section: 'enseignes', realne: true, crumbs: crumbsHub,
      description: `${n} : ${listaY([count(st.mine.length, 'produit', 'produits') + ' avec un prix', st.promos.length && count(st.promos.length, 'promotion', 'promotions'), st.cheapest.length && count(st.cheapest.length, 'produit', 'produits') + ' moins chers qu’ailleurs'].filter(Boolean))}.`,
      head: ld(q.ld) + `<script defer src="${home}liste.js"></script>`,
      html: `${strip(home, x)}
      <h1>${brandIcon(n, home)}${N} : prix et promotions</h1>
      <p class="lst-row"><button type="button" class="ul-add" data-siec-ulub="${esc(n)}" aria-pressed="false">Mon enseigne préférée</button></p>
      <p class="lede">${count(st.mine.length, 'produit', 'produits')} avec un prix ${loc}${st.shared.length ? `, dont ${count(st.shared.length, 'produit', 'produits')} à comparer avec d’autres enseignes` : '. Aucun n’a encore été trouvé dans une autre enseigne'}. Dernier relevé le ${dateText(st.mine.map(p=>p[5][k][4]).filter(Boolean).sort().at(-1)||K.fecha)}.</p>
      <p class="note">${sourceNote()}</p>
      ${K.productos.some(p=>p[11]?.chain===n)?`<p><a class="kt-cta" href="${home}produits/sites-officiels/${K.cats.find(c=>c.s==='sites-officiels').subs.find(t=>t.n===n).s}/">Prix du site officiel →</a></p>`: '<p class="note">Source des prix : site de l’enseigne.</p>'}
      ${Object.values(K.magasins||{}).some(m=>m.n===n)?`<details><summary>Magasins observés</summary><ul>${Object.entries(K.magasins||{}).filter(([,m])=>m.n===n).map(([id,m])=>`<li><a href="../../magasins/${id}/">${esc(m.format)} · ${esc(m.ville)}</a> · ${dateText(m.date)} · ${m.total} relevé${m.total>1?'s':''}</li>`).join('')}</ul></details>`:''}
      <nav class="section-links" aria-label="Sur cette page"><a href="#rayons">Rayons</a><a href="#promotions">Promotions</a><a href="#moins-cher">Les moins chers ici</a><a href="#questions">Questions</a></nav>
      <h2 id="rayons">Produits ${loc} par rayon</h2>
      <div class="kt-subs">${st.perCat.map(({ c, n: m }) => `<a href="${home}produits/${c.s}/"><span>${esc(c.n)}</span><small>${m.toLocaleString('fr-FR')}</small></a>`).join('')}</div>
      <h2 id="promotions">Promotions ${loc}</h2>
      ${promos.length ? `<p>${st.promos.length > LIMITE ? `Les ${LIMITE} plus fortes baisses sur ${st.promos.length.toLocaleString('fr-FR')}` : count(st.promos.length, 'produit', 'produits')} : le prix actuel est inférieur au prix habituel indiqué par l’enseigne. De la plus forte réduction à la plus faible.</p>${promoTable}` : `<p>Les réductions ne sont pas incluses dans le prix du panier.</p>`}
      ${GAZETKI[n]?`<p><a href="${home}prospectus/${storePath(n).split('/')[1]}/">Voir les offres de l’enseigne →</a></p>`:''}
      ${historique(home,n)}
      <h2 id="moins-cher">Les moins chers ${loc}</h2>
      ${cheapest.length ? `<p>${st.cheapest.length > LIMITE ? `${LIMITE} produits sur ${st.cheapest.length.toLocaleString('fr-FR')}` : count(st.cheapest.length, 'produit', 'produits')} moins ${st.cheapest.length === 1 ? 'cher' : 'chers'} ${loc} que dans toutes les autres enseignes comparées. De la plus grande différence à la plus petite.</p>${cheapTable}`
        : st.shared.length ? `<p>Parmi les ${count(st.shared.length, 'produit', 'produits')} que nous connaissons aussi ailleurs, aucun n’est moins cher ${loc} que partout ailleurs.</p>`
        : '<p>Aucun produit de cette enseigne n’a encore été trouvé ailleurs : impossible de comparer les prix.</p>'}
      <h2 id="questions">Questions sur ${N}</h2>${q.html}
      <p class="pill-links"><a href="${home}enseignes/">Toutes les enseignes →</a><a href="${home}produits/">Catalogue des produits →</a></p>` })
  }
  return pages
}

// ---------- Prix (precios reales de katalog/katalog.json → basicos) ----------
// Por cada producto básico y cadena: el producto más barato por unidad (de cualquier marca), marcado si es marca propia,
// y un «top» con los envases más baratos entre todas las cadenas. Con menos de dos cadenas no comparamos nada.
const SIECI = KATALOG ? KATALOG.cadenas.map(c => c.n) : []
const REAL = Object.fromEntries((KATALOG?.basicos || []).map(b => [b.slug, b]))
const catOf = b => b.cat
const parCode = new Map((KATALOG?.productos||[]).filter(p=>p[7]||p[11]?.ean).map(p=>[p[7]||p[11].ean,p]))
const detail = (home,nom,code,date,ville,id) => {
  const article = parCode.get(code)
  if (!article) return esc(nom)
  return `<a href="${home}${RUTA.get(article)}">${esc(nom)}</a><small>${id == null ? `Site officiel · ${dateText(date)}` : `<a href="${home}magasins/${id}/">${esc(ville)} · ${dateText(date)}</a>`}</small>`
}

// Precios de un producto, ordenados por precio por unidad; null si no hay datos de al menos dos cadenas.
function precios(b) {
  const r = REAL[b.slug]
  if (!r) return null
  const filas = Object.entries(r.cadenas)
    .map(([k, v]) => ({ k: +k, n: SIECI[k], porUnidad: v[0], nombre: v[1], precio: v[2], propia: v[3] === 1, code:v[4], date:v[5], ville:v[6], id:v[7] }))
    .sort((a, c) => a.porUnidad - c.porUnidad || a.n.localeCompare(c.n, 'fr'))
  return { r, filas, min: filas[0].porUnidad, max: filas.at(-1).porUnidad, u: JEDN[r.unidad] || r.unidad, par: PAR[r.unidad] || r.unidad }
}

// Panier: no sumamos precios de envases de distinto tamaño. Por cadena: en cuántos productos es la más barata
// y cuánto de media es más cara que la más barata (solo productos con precio en esa cadena).
// Solo entran cadenas con precio para al menos el 70 % de los productos.
function resumenSieci(lista) {
  const minimo = Math.ceil(lista.length * 0.7)
  return SIECI.map((n, k) => {
    const en = lista.map(p => ({ p, f: p.filas.find(x => x.k === k) })).filter(x => x.f)
    return { n, con: en.length, najtansza: en.filter(x => x.f.porUnidad === x.p.min).length,
      sredniaPowyzej: en.length ? en.reduce((s, x) => s + (x.f.porUnidad / x.p.min - 1), 0) / en.length : 0 }
  }).filter(s => s.con && s.con >= minimo).sort((a, b) => b.najtansza - a.najtansza || a.sredniaPowyzej - b.sredniaPowyzej)
}

function pricePages() {
  const pages = []
  const fecha = KATALOG ? dateText(KATALOG.fecha) : ''
  const aviso = (fecha ? `Prix : dernier relevé le ${fecha}. ` : '') + 'Les prix sont indicatifs et peuvent varier selon le magasin et la ville.'
  const datos = BASICS.map(b => ({ b, p: precios(b) }))
  const conDatos = datos.filter(x => x.p)

  // Hub
  {
    const home = '../'
    const resumen = resumenSieci(conDatos.map(x => x.p))
    pages.push({ path: 'prix/', title: 'Comparaison des prix en supermarché', section: 'prix', realne: true,
      description: 'Comparez les prix de plusieurs enseignes pour les mêmes produits, avec la date.',
      html: `<h1>Prix des produits du quotidien</h1>${tiraLogos(home)}
      <p class="lede">Comparez les formats au kilo ou au litre, ou consultez les <a href="#identiques">produits strictement identiques</a>. Les prix proviennent des sites des enseignes.</p>
      <p><a class="kt-cta" href="${home}prix/marques-distributeur/">Marques de distributeur : comparaison des prix →</a> <a class="kt-cta" href="${home}prix/indice-panier/">Indice mensuel du panier →</a> <a class="kt-cta" href="${home}prix/reduflation/">Réduflation →</a> <a class="kt-cta" href="${home}produits/">Catalogue des produits →</a></p>
      ${BASICS.length ? `<p class="lede">${BASICS.length ? `Pour ${count(conDatos.length, 'produit', 'produits')} sur ${BASICS.length}, nous avons des prix dans au moins deux enseignes${fecha ? `, dernier relevé le ${fecha}` : ''}.` : 'La liste des produits de base arrive bientôt.'} Nous retenons le prix unitaire le plus bas de chaque enseigne dans la sélection.</p>
      <nav class="section-links" aria-label="Rayons">${CATS.map((c, k) => datos.some(x => catOf(x.b) === k) ? `<a href="#${CAT_SLUGS[k]}">${c}</a>` : '').join('')}<a href="#panier">Panier de base</a></nav>
      ${CATS.map((c, k) => {
        const list = datos.filter(x => catOf(x.b) === k)
        return list.length ? `<h2 id="${CAT_SLUGS[k]}" class="with-ico">${icono(home, CAT_ICONS[k])}${c}</h2><div class="price-list">${list.map(({ b, p }) => p
          ? `<a href="${home}prix/${b.slug}/"><span class="pl-name">${b.name}<small>${count(p.filas.length, 'enseigne', 'enseignes')} · jusqu’à ${eur(p.max)}/${p.u}</small></span><span class="pl-best">${brandIcon(p.filas[0].n, home)}${esc(p.filas[0].n)}</span><span class="pl-price">dès <b>${eur(p.min)}/${p.u}</b></span></a>`
          : `<a href="${home}prix/${b.slug}/"><span class="pl-name">${b.name}<small>Pas encore assez de prix</small></span><span class="pl-best">–</span><span class="pl-price">–</span></a>`).join('')}</div>` : ''
      }).join('')}
      <h2 id="panier">Panier de base</h2>
      <p>Seules les enseignes avec des prix pour au moins 70 % de la sélection figurent dans ce tableau. Les formats peuvent différer. Nous indiquons pour combien de produits chaque enseigne est la moins chère et de combien elle est plus chère en moyenne que la moins chère. Seules les enseignes avec un prix pour au moins 70 % des produits sont prises en compte.</p>
      ${resumen.length ? `<div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Enseigne</th><th scope="col">La moins chère pour</th><th scope="col">Plus chère en moyenne de</th><th scope="col">Produits avec un prix</th></tr></thead><tbody>
      ${resumen.map((s, i) => `<tr><th scope="row"><a href="${home}${storePath(s.n)}">${brandIcon(s.n, home)}${esc(s.n)}</a></th><td${i === 0 ? ' class="kt-best"' : ''}>${s.najtansza}</td><td>${Math.round(s.sredniaPowyzej * 100)}\u00a0%</td><td>${s.con} sur ${conDatos.length}</td></tr>`).join('')}</tbody></table></div>` : '<p>Pas encore assez de prix pour comparer le panier.</p>'}
      ` : ''}
      ${KATALOG?.source ? `<h2 id="identiques">Même produit, enseignes différentes</h2><p class="note">Les 300 produits présents dans le plus d’enseignes. Ces prix ne garantissent pas le prix en rayon.${KATALOG.desde===KATALOG.fecha?'':` Du ${dateText(KATALOG.desde)} au ${fecha}.`}</p>
      <div class="kt-wrap"><table class="kt"><thead><tr><th>Produit</th><th>Prix le plus bas</th><th>Prix le plus haut</th></tr></thead><tbody>${KATALOG.productos.filter(p=>Object.keys(p[5]).length>1).sort((a,b)=>Object.keys(b[5]).length-Object.keys(a[5]).length).slice(0,300).map(p=>{
        const offres=Object.entries(p[5]).sort((a,b)=>a[1][0]-b[1][0])
        const cell=([k,v])=>`<td>${eur(v[0])}<small>${esc(KATALOG.cadenas[k].n)} · ${esc(v[5])} · ${dateText(v[4])}</small></td>`
        return `<tr><th scope="row"><a href="../${RUTA.get(p)}">${esc(p[0])}</a><small>${esc(p[1])}</small></th>${cell(offres[0])}${cell(offres.at(-1))}</tr>`
      }).join('')}</tbody></table></div>` : ''}

      <p class="note">${aviso} <a href="${home}comment-ca-marche/">Comment nous comparons les prix →</a></p>` })
  }

  // Una página por producto básico
  for (const { b, p } of datos) {
    const home = '../../', k = catOf(b)
    const related = BASICS.filter(x => x !== b && catOf(x) === k)
    const relatedHtml = related.length ? `<h2>Prix d’autres produits : ${CATS[k].toLowerCase()}</h2><p class="pill-links">${related.map(x => `<a href="${home}prix/${x.slug}/">${x.name}</a>`).join('')}</p>` : ''
    const pytania = p ? faq([
      [`Où le prix ${b.gen} est-il le plus bas ?`, `${lokal(p.filas[0].n).replace(/^c/, 'C')} : ${esc(p.filas[0].nombre)} coûte ${eur(p.filas[0].precio)}, soit ${eur(p.min)} ${p.par}.`],
      ['Quel écart de prix entre les enseignes ?', `${p.par[0].toUpperCase() + p.par.slice(1)}, le moins cher est à ${eur(p.min)} et le plus cher à ${eur(p.max)}. L’écart est de ${Math.round((p.max / p.min - 1) * 100)}\u00a0%.`],
      ['S’agit-il des prix d’un seul magasin ?', 'Non. Pour chaque enseigne, nous retenons le prix unitaire le plus bas de notre sélection. Chaque ligne précise la date du prix.']
    ]) : faq([['Pourquoi ce produit n’est-il pas encore comparé ?', 'Nous comparons un produit lorsque nous trouvons son prix dans au moins deux enseignes. Ce n’est pas encore le cas pour celui-ci. La page sera complétée dès que nous aurons plus de prix.']])

    if (!p) {
      pages.push({ path: 'prix/' + b.slug + '/', title: `Prix ${b.gen}`, section: 'prix', realne: true, crumbs: [['Prix', 'prix/']],
        description: `Prix ${b.gen} : pas encore assez de prix pour comparer les enseignes. Conseils pour bien acheter.`,
        head: ld(pytania.ld),
        html: `<div class="sheet-head">${imgIlustracion(home, { tipo: b.slug })}<div><h1>Prix ${b.gen} en supermarché</h1>
        <p class="lede">Nous n’avons pas encore assez de prix pour comparer ce produit.</p></div></div>
        <p class="note">Les prix sont indicatifs et peuvent varier selon le magasin et la ville.</p>
        <h2 id="conseils">À quoi faire attention</h2><p>${b.tip}</p>
        <h2 id="questions">Questions</h2>${pytania.html}
        ${relatedHtml}` })
      continue
    }

    const first = p.filas[0]
    pages.push({ path: 'prix/' + b.slug + '/', title: `Prix ${b.gen}`, section: 'prix', realne: true, crumbs: [['Prix', 'prix/']],
      description: `Prix ${b.gen} : dès ${eur(p.min)}/${p.u} ${lokal(first.n)}. Comparaison de ${count(p.filas.length, 'enseigne', 'enseignes')} et formats les moins chers.`,
      head: ld(pytania.ld),
      html: `<div class="sheet-head">${imgIlustracion(home, { tipo: b.slug })}<div><h1>Prix ${b.gen} en supermarché</h1>
      <p class="lede">Le moins cher ${lokal(first.n)} : <b>${eur(p.min)}/${p.u}</b>. Nous comparons ${count(p.filas.length, 'enseigne', 'enseignes')} avec des relevés pour cette famille. Les marques et les formats peuvent varier.</p></div></div>
      <div class="cn-staty" role="group" aria-label="Prix ${p.par} en bref">
       <div class="cn-st cn-st-min"><span>Le moins cher</span><b>${eur(p.min)}/${p.u}</b><small>${esc(first.n)}</small></div>
       <div class="cn-st"><span>En moyenne</span><b>${eur(Math.round(p.filas.reduce((s, f) => s + f.porUnidad, 0) / p.filas.length))}/${p.u}</b><small>${count(p.filas.length, 'enseigne', 'enseignes')}</small></div>
       <div class="cn-st"><span>Le plus cher</span><b>${eur(p.max)}/${p.u}</b><small>${esc(p.filas.at(-1).n)}</small></div>
       <div class="cn-st cn-st-roz"><span>Écart</span><b>${Math.round((p.max / p.min - 1) * 100)}\u00a0%</b><small>entre le moins cher et le plus cher</small></div>
      </div>
      <p class="note">${aviso}</p>
      <nav class="section-links" aria-label="Sur cette page"><a href="#enseignes">Comparaison des enseignes</a><a href="#formats">Formats par prix unitaire</a><a href="#conseils">Conseils</a><a href="#lexique">Lexique</a><a href="#questions">Questions</a></nav>
      <h2 id="enseignes">Comparaison des enseignes</h2>
      <div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Enseigne</th><th scope="col">Produit</th><th scope="col">Prix</th><th scope="col">${p.par[0].toUpperCase() + p.par.slice(1)}</th><th scope="col">Écart</th></tr></thead><tbody>
      ${p.filas.map((f, i) => `<tr><th scope="row"><a href="${home}${storePath(f.n)}">${brandIcon(f.n, home)}${esc(f.n)}</a></th><td>${detail(home,f.nombre,f.code,f.date,f.ville,f.id)}${f.propia ? '<small>marque de distributeur</small>' : ''}</td><td>${eur(f.precio)}</td><td${i === 0 ? ' class="kt-best"' : ''}>${eur(f.porUnidad)}/${p.u}</td><td>${i === 0 ? 'le moins cher' : '+' + eur(f.porUnidad - p.min) + ' (' + Math.round((f.porUnidad / p.min - 1) * 100) + '\u00a0%)'}</td></tr>`).join('')}</tbody></table></div>
      <h2 id="formats">Formats par prix unitaire</h2>
      <div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Enseigne</th><th scope="col">Produit</th><th scope="col">Prix</th><th scope="col">${p.par[0].toUpperCase() + p.par.slice(1)}</th></tr></thead><tbody>
      ${p.r.top.map(([j, nombre, precio, porUnidad, code, date, ville, id]) => `<tr><th scope="row"><a href="${home}${storePath(SIECI[j])}">${brandIcon(SIECI[j], home)}${esc(SIECI[j])}</a></th><td>${detail(home,nombre,code,date,ville,id)}</td><td>${eur(precio)}</td><td>${eur(porUnidad)}/${p.u}</td></tr>`).join('')}</tbody></table></div>
      <h2 id="conseils">À quoi faire attention</h2><p>${b.tip}</p>
      <ul><li>Comparez le prix ${p.par}, pas le prix du paquet.</li><li>Consultez <a href="${home}enseignes/">les enseignes et leurs promotions</a> avant de faire de grosses courses.</li></ul>
      <h2 id="lexique">Lexique</h2>
      <dl class="cn-slownik">
       <dt>Prix ${p.par}</dt><dd>Le prix du paquet ramené ${p.par}. Il permet de comparer honnêtement des formats de tailles différentes.</dd>
       <dt>Prix moyen</dt><dd>La moyenne des offres les moins chères de ce produit dans chaque enseigne comparée.</dd>
       <dt>Marque de distributeur</dt><dd>Produit vendu sous la marque de l’enseigne. Généralement moins cher que l’équivalent de grande marque.</dd>
       <dt>Promotion</dt><dd>Prix réduit que l’enseigne affiche à côté du prix habituel. Les réductions signalées sont exclues de ce tableau.</dd>
      </dl>
      <h2 id="questions">Questions</h2>${pytania.html}
      ${relatedHtml}` })
  }
  return pages
}

export function sectionPages() {
  return [...storePages(), ...pricePages(), ...katalogPages()]
}
// enseignes/ + una página por cadena, prix/ + productos básicos, y el catálogo.
export const SECTION_COUNT = 1 + (KATALOG ? KATALOG.cadenas.length : 0) + 1 + BASICS.length + KATALOG_COUNT
