// Catalogue: categoría → subcategoría → producto → precio en cada enseigne, con los datos de katalog/katalog.json.
// Además, la comparación de marcas de distribuidor. Sin fichero de datos no se genera ninguna página.
import { readFileSync, existsSync } from 'node:fs'
import catalog from './data.js'
import { lokal } from './sections-data.mjs'
import { cargar as cargarHistorial, historialFicha } from './historial.mjs'
import { FAMILLES, compararMarques, resumenMarques, tipoProducto } from './marques.mjs'
import { series as seriesHistorial, indicePanier, reduflation, grafico, mesCorto, MIN_PARES } from './historial.mjs'
const { brandIcon } = catalog

// Solo se enlaza la tienda online de la propia cadena; nunca plataformas de reparto (el origen de los precios no se muestra).
const POSREDNICY = /(^|\.)(wolt\.com|glovoapp\.com|deliveroo\.fr|ubereats\.com|just-eat\.fr|bolt\.eu)$/
const wlasnySklep = u => { try { return u && !POSREDNICY.test(new URL(u).host) ? u : "" } catch { return "" } }
const PLIK = new URL('./katalog/katalog.json', import.meta.url)
const D = existsSync(PLIK) ? JSON.parse(readFileSync(PLIK, 'utf8')) : null
// Historial mensual de precios (historial.mjs): gráfico en la ficha cuando hay al menos dos meses.
const HIST = cargarHistorial()
// Comparación de marcas de distribuidor por tipo de producto (marques.mjs).
const MDD = compararMarques(D)

// Datos de Open Food Facts por EAN (katalog/off.json). Opcional: sin el archivo, las fichas salen sin composición.
const PLIK_OFF = new URL('./katalog/off.json', import.meta.url)
const OFF = existsSync(PLIK_OFF) ? JSON.parse(readFileSync(PLIK_OFF, 'utf8')) : {}
// Los 14 alérgenos de la UE (códigos cortos).
const ALERGENY = { gl: 'Céréales contenant du gluten', sk: 'Crustacés', ja: 'Œufs', ry: 'Poissons', ar: 'Arachides', so: 'Soja', ml: 'Lait (lactose)',
  or: 'Fruits à coque', se: 'Céleri', go: 'Moutarde', sz: 'Sésame', si: 'Anhydride sulfureux et sulfites', lu: 'Lupin', mi: 'Mollusques' }
// Filas de la tabla nutricional: [etiqueta, unidad, sangrado]
const WARTOSCI = [['Énergie', 'kcal', 0], ['Matières grasses', 'g', 0], ['dont acides gras saturés', 'g', 1], ['Glucides', 'g', 0], ['dont sucres', 'g', 1], ['Fibres alimentaires', 'g', 0], ['Protéines', 'g', 0], ['Sel', 'g', 0]]
// Colores del Nutri-Score con texto legible (contraste AA): blanco sobre A y E, verde oscuro sobre B, C y D.
const NUTRI_KOLOR = { a: '#038141', b: '#85bb2f', c: '#fecb02', d: '#ee8100', e: '#c2330c' }
const NUTRI_TEXTO = { a: '#fff', b: '#103e35', c: '#103e35', d: '#103e35', e: '#fff' }
// Grupos NOVA (grado de transformación).
const NOVA = { 1: 'aliments peu ou pas transformés', 2: 'ingrédients culinaires transformés', 3: 'aliments transformés', 4: 'produits ultra-transformés' }

// Sección «Composition et valeurs nutritionnelles»; cadena vacía si no hay datos para ese EAN.
function sklad(ean, unidad) {
  const o = ean && OFF[ean]
  if (!o) return ''
  const num = (v, u) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: v < 1 && u !== 'kcal' ? 2 : 1 })} ${u}`
  const por = unidad === 'l' ? '100 ml' : '100 g'
  const al = (o.a || []).map(c => ALERGENY[c]).filter(Boolean), tr = (o.t || []).map(c => ALERGENY[c]).filter(Boolean)
  const wiersze = o.n ? WARTOSCI.map(([e, u, s], i) => o.n[i] == null ? '' : `<tr${s ? ' class="kt-sub"' : ''}><th scope="row">${e}</th><td>${num(o.n[i], u)}</td></tr>`).join('') : ''
  return `<section class="kt-sklad"><h2>Composition et valeurs nutritionnelles</h2>
      ${o.g ? `<p class="kt-nutri">Nutri-Score <span class="kt-ns" style="background:${NUTRI_KOLOR[o.g]};color:${NUTRI_TEXTO[o.g]}" title="Nutri-Score ${o.g.toUpperCase()}">${o.g.toUpperCase()}</span></p>` : ''}
      ${o.v ? `<p class="kt-nutri">Groupe NOVA <span class="kt-nova" title="NOVA ${o.v}">${o.v}</span> <small class="kt-nova-t">${NOVA[o.v]}</small></p>` : ''}
      ${o.i ? `<h3>Ingrédients</h3><p class="kt-ing">${esc(o.i).replace(/_([^_]+)_/g, '<b>$1</b>')}</p>` : ''}
      ${al.length ? `<p class="kt-alerg"><strong>Allergènes :</strong> ${al.map(a => `<span>${esc(a)}</span>`).join('')}</p>` : ''}
      ${tr.length ? `<p class="kt-alerg kt-slady"><strong>Peut contenir :</strong> ${tr.map(a => `<span>${esc(a)}</span>`).join('')}</p>` : ''}
      ${wiersze ? `<h3>Valeurs nutritionnelles pour ${por}</h3><table class="kt-nut"><tbody>${wiersze}</tbody></table>` : ''}
      <p class="note kt-off">Source : Open Food Facts, ODbL. <strong>Vérifiez la composition sur l’emballage.</strong> Les données proviennent de la base <a href="https://fr.openfoodfacts.org/produit/${esc(ean)}" target="_blank" rel="noopener">Open Food Facts</a> (alimentée par les utilisateurs et les fabricants) et peuvent être incomplètes ou obsolètes. Licence de la base : <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>, contenu : <a href="https://opendatacommons.org/licenses/dbcl/1-0/" target="_blank" rel="noopener">DbCL</a>.</p></section>`
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const eur = g => (g / 100).toFixed(2).replace('.', ',') + '\u00a0€'
// Unidades internas del catálogo: kg, l y piece.
const JEDN = { kg: 'kg', l: 'l', piece: 'pièce' }
const PAR = { kg: 'au kilo', l: 'au litre', piece: 'à la pièce' }
// En francés, 0 y 1 van en singular.
const liczba = (n, a, b) => `${n.toLocaleString('fr-FR')} ${n <= 1 ? a : b}`
const data = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

// Iconos de categoría (iconos/*.svg) por slug de categoría del catálogo. Ejemplo: { epicerie: 'spizarnia', boissons: 'napoje' }
const IKONY = {boissons:'kawa-herbata', 'rayon-frais':'nabial-jaja-sery',epicerie:'pieczywo'}
// Miniatura del producto: su foto o, si no tiene (o falla al cargar), el icono de su categoría sobre fondo suave.
export const miniatura = (p, home) => { const ico = `${home}iconos/${IKONY[D.cats[p[2]]?.s] || 'koszyk'}.svg`
  return p[8] ? `<img class="kt-thumb" src="${esc(p[8])}" alt="" width="44" height="44" loading="lazy" onerror="this.onerror=null;this.src='${ico}';this.classList.add('kt-ph')">` : `<img class="kt-thumb kt-ph" src="${ico}" alt="" width="44" height="44" loading="lazy">` }
const ikona = (home, slug, size = 26) => `<img class="kt-ico" src="${home}iconos/${IKONY[slug] || 'koszyk'}.svg" width="${size}" height="${size}" alt="">`

// Tira de logos que se desplaza sola (se para al pasar el ratón y si el sistema pide menos movimiento).
// Cada logo lleva a la página de esa cadena. La primera vuelta es navegable con teclado;
// las copias que hacen el bucle se ocultan a lectores y al tabulador.
export function tiraLogos(home) {
  if (!D || !D.cadenas.length) return ''
  const vuelta = oculto => D.cadenas.map(c => `<li${oculto ? ' aria-hidden="true"' : ''}><a href="${home}${catalog.storePath(c.n)}"${oculto ? ' tabindex="-1"' : ''} title="Prix et produits : ${esc(c.n)}">${catalog.brandFiles[c.n] ? `<img src="${home}brands/${catalog.brandFiles[c.n]}" alt="" height="34">` : ''}<span>${esc(c.n)}</span></a></li>`).join('')
  const vueltas = Math.max(2, Math.ceil(12 / D.cadenas.length))
  const pista = vuelta(false) + Array.from({ length: vueltas * 2 - 1 }, () => vuelta(true)).join('')
  return `<nav class="tira" aria-label="Enseignes dont nous comparons les prix"><ul class="tira-pista">${pista}</ul></nav>`
}

function zrodla(c) {
  if(c?.s==='sites-officiels')return '<p class="note">Les prix proviennent des pages publiques des enseignes. Ouvrez une fiche pour consulter le lien et la date. La disponibilité et le tarif peuvent varier selon le magasin.</p>'

  return `<p class="note kt-src">Dernier relevé du catalogue : ${data(D.fecha)}. Les prix sont indicatifs et peuvent varier selon le magasin et la ville. Le même produit est reconnu d’une enseigne à l’autre grâce à son code-barres (EAN).</p>`
}

const idLista = p => RUTA.get(p).split('/').at(-2)
const nombreLista = p => `${p[0]}${p[1] && !p[0].includes(p[1]) ? ' ' + p[1] : ''}`
// «+ Lista» del catálogo; katalog.js lo convierte en «− N +» cuando el producto ya está en la lista.
const botonLista = p => `<span class="kt-q" data-id="${esc(idLista(p))}" data-n="${esc(nombreLista(p))}"><button type="button" class="lst-add kt-add" data-dodaj data-id="${esc(idLista(p))}" data-n="${esc(nombreLista(p))}" aria-pressed="false" aria-label="Ajouter à la liste : ${esc(nombreLista(p))}">Liste</button></span>`
// Tarjeta de producto: foto (o icono de su categoría), nombre, formato, precio más bajo y botón de lista.
export function tarjeta(p, home) {
  const ceny = Object.entries(p[5]).map(([k, v]) => [+k, v]).sort((a, b) => a[1][0] - b[1][0])
  const [k, v] = ceny[0], u = JEDN[p[4]] || p[4], url = home + RUTA.get(p)
  const ico = `${home}iconos/${IKONY[D.cats[p[2]]?.s] || 'koszyk'}.svg`
  const foto = p[8] ? `<img src="${esc(p[8])}" alt="" width="120" height="120" loading="lazy" onerror="this.onerror=null;this.src='${ico}';this.classList.add('kt-ph')">` : `<img class="kt-ph" src="${ico}" alt="" width="120" height="120" loading="lazy">`
  return `<li class="kt-card"><a class="kt-card-img" href="${url}" tabindex="-1" aria-hidden="true">${foto}</a><div class="kt-card-txt"><a class="kt-card-n" href="${url}">${esc(p[0])}</a>${p[1] ? `<small>${esc(p[1])}</small>` : ''}</div>
    <p class="kt-card-p"><b>${ceny.length > 1 ? '<span>dès </span>' : ''}${eur(v[0])}</b>${v[1] && p[4] ? `<small>${eur(v[1])}/${u}</small>` : ''}<span class="kt-card-s">${ceny.length > 1 ? `${brandIcon(D.cadenas[k].n, home)}${esc(D.cadenas[k].n)} · ${ceny.length} enseignes` : `${brandIcon(D.cadenas[k].n, home)}${esc(D.cadenas[k].n)}`}</span></p>${botonLista(p)}</li>`
}
const tarjetas = (lista, home) => `<ul class="kt-cards">${lista.map(p => tarjeta(p, home)).join('')}</ul>`
const skrypty = home => `<script defer src="${home}liste.js"></script><script defer src="${home}katalog.js"></script>`
const slugSieci = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '')

// Ordenar y filtrar (katalog.js): barra encima de la tabla. Los parámetros van en la URL (?sort=, porown=, min=, max=, bez=).
function filtry(uzyte, home) {
  return `<form class="kt-filtry" data-kt-filtry aria-label="Tri et filtres">
    <label class="kt-f"><span>Trier par</span><select name="sort"><option value="">Par défaut</option><option value="zl">Économie (€)</option><option value="pct">Économie (%)</option><option value="jedn">Prix unitaire</option></select></label>
    <label class="kt-f kt-f-chk"><input type="checkbox" name="porown"><span>Produits comparables uniquement</span></label>
    <fieldset class="kt-f kt-f-cena"><legend>Prix (€)</legend><input type="number" name="min" inputmode="decimal" min="0" step="0.01" placeholder="min" aria-label="Prix minimum (€)"><span aria-hidden="true">–</span><input type="number" name="max" inputmode="decimal" min="0" step="0.01" placeholder="max" aria-label="Prix maximum (€)"></fieldset>
    <details class="kt-f kt-f-bez"><summary>Exclure des enseignes</summary><div class="kt-bez">${uzyte.map(k => `<label><input type="checkbox" name="bez" value="${slugSieci(D.cadenas[k].n)}" data-k="${k}"><span>${brandIcon(D.cadenas[k].n, home)}${esc(D.cadenas[k].n)}</span></label>`).join('')}</div></details>
    <button type="button" class="kt-f-reset" data-reset hidden>Réinitialiser les filtres</button>
    <p class="kt-f-st" role="status" aria-live="polite"></p>
  </form>`
}

function tabela(lista, home, conFiltros = false) {
  const uzyte = [...new Set(lista.flatMap(p => Object.keys(p[5]).map(Number)))].sort((a, b) => a - b)
  const wiersze = lista.map(p => {
    const ceny = Object.entries(p[5]).map(([k, v]) => [+k, v])
    const min = Math.min(...ceny.map(([, v]) => v[0]))
    // data-p: «cadena:precio:precio por unidad» de cada cadena; katalog.js ordena y filtra con ello sin volver a leer el DOM.
    // Los productos «do weryfikacji» no llevan data-p: katalog.js no los ordena por ahorro ni por precio por unidad.
    const dp = conFiltros && !p[10] ? ` data-p="${ceny.map(([k, v]) => `${k}:${v[0]}:${p[4] ? v[1] || 0 : 0}`).join(',')}" data-u="${p[4] || ''}"` : ''
    return `<tr${dp}><th scope="row" class="kt-has-img"><div class="kt-thc kt-thc2">${miniatura(p, home)}<div class="kt-nm"><a href="${home}${RUTA.get(p)}" title="${esc(nombreLista(p))}">${esc(p[0])}</a>${p[1] ? `<small>${esc(p[1])}</small>` : ''}</div>${botonLista(p)}</div></th>${uzyte.map(k => {
      const v = p[5][k]
      if (!v) return `<td class="kt-no" data-k="${k}">–</td>`
      const naj = ceny.length > 1 && v[0] === min && !p[10]
      return `<td data-k="${k}" data-s="${esc(D.cadenas[k].n)}"${naj ? ' class="kt-best"' : ''}>${v[2] && v[2] > v[0] ? `<s>${eur(v[2])}</s>` : ''}${eur(v[0])}${v[1] && p[4] ? `<small>${eur(v[1])}/${JEDN[p[4]] || p[4]}</small>` : ''}</td>`
    }).join('')}</tr>`
  }).join('')
  return `${conFiltros ? filtry(uzyte, home) : ''}<div class="kt-wrap"><table class="kt"${conFiltros ? ' data-kt' : ''}><thead><tr><th scope="col" class="kt-th-prod">Produit</th>${uzyte.map(k => `<th scope="col" data-k="${k}">${brandIcon(D.cadenas[k].n, home)}<span>${esc(D.cadenas[k].n)}</span></th>`).join('')}</tr></thead><tbody>${wiersze}</tbody></table></div>`
}
const slugify = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const RUTA = new Map()
const anciensNoms=JSON.parse(readFileSync(new URL('./lector/noms-historiques.json',import.meta.url)))
if (D) {
  const usadas = new Set()
  for (const p of D.productos) {
    const c = D.cats[p[2]], s = c.subs[p[3]]
    const id = slugify(String(p[6]))
    let corto = p[7] ? id.slice(-8) : id, r
    const nomLien=anciensNoms[p[11]?.sku] ?? p[12]?.name ?? p[0]
    do { r = `produits/${c.s}/${s.s}/${slugify(nomLien).slice(0, 60).replace(/-$/, '')}-${corto}/`; corto = id.slice(-(corto.length + 4)) + (corto.length >= id.length ? usadas.size : '') } while (usadas.has(r))
    usadas.add(r); RUTA.set(p, r)
  }
}

const POR_PAGINA = 500
const porzadek = (a, b) => Object.keys(b[5]).length - Object.keys(a[5]).length || a[0].localeCompare(b[0], 'fr')

function strony() {
  if (!D) return []
  const out = []
  const wCat = D.cats.map((c, i) => D.productos.filter(p => p[2] === i))
  const wielu = D.productos.filter(p => Object.keys(p[5]).length > 1).length
  const wSubAll = D.cats.map((c, i) => c.subs.map((s, j) => wCat[i].filter(p => p[3] === j)))

  // Portada del catálogo
  {
    const home = '../'
    out.push({ path: 'produits/', title: 'Catalogue des produits et des prix en supermarché', section: 'produits', realne: true,
      description: D.cadenas.length ? `${liczba(D.productos.length, 'produit', 'produits')} avec leur prix dans ${liczba(D.cadenas.length, 'enseigne', 'enseignes')} : ${D.cadenas.map(c => c.n).join(', ')}.` : 'Catalogue des produits de supermarché avec leur prix dans chaque enseigne.',
      html: `<h1>Catalogue des produits</h1>
      <p class="lede">${D.productos.length ? `${liczba(D.productos.length, 'produit', 'produits')} avec leur prix dans ${liczba(D.cadenas.length, 'enseigne', 'enseignes')}. ${liczba(wielu, 'produit est', 'produits sont')} vendus dans au moins deux, pour voir tout de suite où c’est moins cher.` : 'Le catalogue est en cours de préparation : les premiers produits arrivent bientôt.'}</p>
      ${tiraLogos(home)}
      <p><a class="kt-cta" href="${home}prix/marques-distributeur/">Comparaison des marques de distributeur →</a></p>
      <div class="kt-cats">${D.cats.map((c, i) => `<div class="kt-cat"><h2>${ikona(home, c.s)}<a href="${home}produits/${c.s}/">${esc(c.n)}</a> <small>${wCat[i].length.toLocaleString('fr-FR')}</small></h2><p>${c.subs.map(s => `<a href="${home}produits/${c.s}/${s.s}/">${esc(s.n)}</a>`).join(' · ')}</p></div>`).join('')}</div>
      ${zrodla()}` })
  }

  D.cats.forEach((c, i) => {
    const home = '../../'
    const lista = wCat[i]
    const wSub = c.subs.map((s, j) => lista.filter(p => p[3] === j))
    const top = lista.filter(p => Object.keys(p[5]).length > 1).sort(porzadek).slice(0, 25)
    out.push({ path: `produits/${c.s}/`, title: `${c.n} : prix en supermarché`, section: 'produits', realne: true, crumbs: [['Catalogue', 'produits/']],
      description: `${c.n} : ${liczba(lista.length, 'produit', 'produits')} avec leur prix en supermarché.`,
      head: skrypty(home), html: `<h1 class="kt-h1">${ikona(home, c.s, 40)}${esc(c.n)}</h1>${c.s==='sites-officiels'?'':tiraLogos(home)}<p class="lede">${liczba(lista.length, 'produit', 'produits')} dans ${c.s==='sites-officiels'?liczba(c.subs.length,'enseigne','enseignes'):liczba(c.subs.length, 'sous-catégorie', 'sous-catégories')}.</p>
      <div class="kt-subs">${c.subs.map((s, j) => `<a href="${home}produits/${c.s}/${s.s}/"><span>${esc(s.n)}</span><small>${wSub[j].length}</small></a>`).join('')}</div>
      ${top.length ? `<h2>Dans plusieurs enseignes</h2>${tarjetas(top, home)}` : ''}${zrodla(c)}` })

    c.subs.forEach((s, j) => {
      const home = '../../../'
      const l = wSub[j].sort(porzadek)
      const n = l.filter(p => Object.keys(p[5]).length > 1).length
      // Los rayones grandes se reparten en páginas (produits/<cat>/<sub>/page/N/).
      const paginas = Math.max(1, Math.ceil(l.length / POR_PAGINA))
      for (let pag = 1; pag <= paginas; pag++) {
      const home = pag === 1 ? '../../../' : '../../../../../', url = i => `${home}produits/${c.s}/${s.s}/${i > 1 ? `page/${i}/` : ''}`
      const trozo = l.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA)
      const navegacion = paginas > 1 ? `<nav class="pill-links" aria-label="Pages">${Array.from({ length: paginas }, (_, i) => i + 1 === pag ? `<span aria-current="page">Page ${i + 1}</span>` : `<a href="${url(i + 1)}">Page ${i + 1}</a>`).join('')}</nav>` : ''
      out.push({ path: `produits/${c.s}/${s.s}/${pag > 1 ? `page/${pag}/` : ''}`, title: `${s.n}${D.cats.some(o => o !== c && o.subs.some(x => x.n === s.n)) ? ` (${c.n.toLowerCase()})` : ''} : comparaison des prix${pag > 1 ? ` (page ${pag})` : ''}`, section: 'produits', realne: true, crumbs: [['Catalogue', 'produits/'], [c.n, `produits/${c.s}/`]],
        description: `${s.n} : ${liczba(l.length, 'produit', 'produits')} avec leur prix en supermarché${pag > 1 ? `, page ${pag} sur ${paginas}` : ''}.`,
        head: skrypty(home), html: `<h1 class="kt-h1">${ikona(home, c.s, 40)}${esc(s.n)}</h1><p class="lede">${liczba(l.length, 'produit', 'produits')}${n ? `, dont ${n} dans plus d’une enseigne (en haut de la liste). Le prix le plus bas est mis en évidence.` : '.'}</p>
        ${tabela(trozo, home, trozo.length >= 8)}${navegacion}
        <p class="pill-links">${c.subs.filter(x => x !== s).map(x => `<a href="${home}produits/${c.s}/${x.s}/">${esc(x.n)}</a>`).join('')}</p>${zrodla(c)}` })
      }
    })
  })

  // «Moins cher ailleurs»: por subcategoría, cada producto con su precio por unidad más bajo y las palabras del nombre.
  const SLOWA_OGOLNE = new Set(['extra', 'classic', 'classique', 'premium', 'super', 'mini', 'maxi', 'grand', 'grande', 'petit', 'petite', 'format', 'lot', 'pack', 'nouveau', 'nouvelle', 'avec', 'sans', 'pour'])
  const slowa = n => new Set(slugify(n).split('-').filter(w => w.length >= 4 && !/\d/.test(w) && !SLOWA_OGOLNE.has(w)))
  const jednostkowo = p => {
    let mejor = null
    for (const [k, v] of Object.entries(p[5])) if (v[1] > 0 && (!mejor || v[1] < mejor.jedn)) mejor = { k: +k, jedn: v[1], cena: v[0] }
    return mejor
  }
  const wSubInfo = wSubAll.map(subs => subs.map(l => l.map(p => ({ p, j: p[4] ? jednostkowo(p) : null, w: slowa(p[0]) })).filter(x => x.j)))
  // Porcentajes del nombre («3,6 %», «82 %»): si los dos los tienen, deben coincidir.
  const procenty = n => [...String(n).matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map(m => m[1].replace(',', '.')).sort().join('|')
  function tansze(p) {
    // A la pieza las fuentes cuentan cosas distintas (un paquete de 8 rollos = 1 pieza): no se compara.
    const mio = p[4] && p[4] !== 'piece' ? jednostkowo(p) : null
    if (!mio) return []
    const w = slowa(p[0]), pr = procenty(p[0])
    if (!w.size) return []
    const out = []
    for (const x of wSubInfo[p[2]][p[3]] || []) {
      if (x.p === p || x.p[4] !== p[4] || x.j.jedn >= mio.jedn * 0.97) continue
      // Más de un 75 % más barato por unidad casi siempre es otro producto o un dato mal leído.
      if (x.j.jedn < mio.jedn * 0.25) continue
      if (pr) { const o = procenty(x.p[0]); if (o && o !== pr) continue }
      let wspolne = 0
      for (const s of x.w) if (w.has(s)) wspolne++
      if (wspolne >= Math.min(2, w.size)) out.push(x)
    }
    return out.sort((a, b) => a.j.jedn - b.j.jedn).slice(0, 5).map(x => ({ ...x, pct: Math.round((1 - x.j.jedn / mio.jedn) * 100) }))
  }

  // Fichas de producto
  const tytuly = new Map()
  for (const p of D.productos) { const t = `${p[0]}${p[1] && !p[0].includes(p[1]) ? ' ' + p[1] : ''}`; tytuly.set(t, (tytuly.get(t) || 0) + 1) }
  const vistos = new Map()
  // Los doce productos con más enseñas de cada rayón, calculados una sola vez.
  const cabeza = new Map()
  const primeros = (i, j) => { const k = i + '/' + j; if (!cabeza.has(k)) cabeza.set(k, [...(wSubAll[i][j] || [])].sort((a, b) => Object.keys(b[5]).length - Object.keys(a[5]).length).slice(0, 12)); return cabeza.get(k) }
  for (const p of D.productos) {
    const c = D.cats[p[2]], s = c.subs[p[3]], home = '../../../../'
    const nombre = `${p[0]}${p[1] && !p[0].includes(p[1]) ? ' ' + p[1] : ''}`
    const sieci = Object.entries(p[5]).map(([k, v]) => ({ k: +k, n: D.cadenas[k].n, cena: v[0], jedn: v[1], przed: v[2], date:v[4], ville:v[5], magasin:v[6], url: wlasnySklep(v[3]) })).sort((a, b) => a.cena - b.cena)
    const min = sieci[0], max = sieci.at(-1)
    let tytul = `${nombre} : prix${sieci.length > 1 ? ` dans ${sieci.length} enseignes` : ` ${lokal(min.n)}`}`
    if (tytuly.get(nombre) > 1) { const n = (vistos.get(nombre) || 0) + 1; vistos.set(nombre, n); tytul += n > 1 ? ` (variante ${n})` : '' }
    const u = JEDN[p[4]] || p[4], par = PAR[p[4]] || ''
    const taniej = D.source ? [] : tansze(p)
    const podobne = primeros(p[2], p[3]).filter(x => x !== p && !taniej.some(t => t.p === x)).slice(0, 6)
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p[0], ...(p[7] ? { [p[7].length===8?'gtin8':'gtin13']: p[7] } : {}), category: `${c.n} > ${s.n}`, ...(p[8] ? { image: p[8] } : {}),
      offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: (min.cena / 100).toFixed(2), highPrice: (max.cena / 100).toFixed(2), offerCount: sieci.length } }
    if (D.source) delete ld.offers // Un relevé de prix passé n’est pas une offre de vente.
    const id = RUTA.get(p).split('/').at(-2)
    // Rango de precios y de precio por unidad entre enseignes.
    const conJedn = sieci.filter(x => x.jedn > 0).sort((a, b) => a.jedn - b.jedn)
    const rango = sieci.length > 1 ? `<p class="kt-rango"><span>Fourchette de prix : <b>${eur(min.cena)}</b> – <b>${eur(max.cena)}</b> dans ${sieci.length} enseignes</span>${conJedn.length > 1 && p[4] ? `<span>Prix ${par} : ${eur(conJedn[0].jedn)} – ${eur(conJedn.at(-1).jedn)}</span>` : conJedn.length && p[4] ? `<span>Prix ${par} : dès ${eur(conJedn[0].jedn)}</span>` : ''}</p>` : conJedn.length && p[4] ? `<p class="kt-rango"><span>Prix ${par} : <b>${eur(conJedn[0].jedn)}</b></span></p>` : ''
    // Equivalentes: la marca de distribuidor más barata de cada grupo para el mismo tipo de producto (marques.mjs).
    const tipo = MDD.length ? tipoProducto(p[0]) : null, fila = tipo && MDD.find(t => t.slug === tipo.slug)
    const equivalentes = fila && fila.unidad === p[4] ? Object.values(fila.fam).filter(x => x.p !== p).sort((a, b) => a.jedn - b.jedn) : []
    // Ficha rica = composición de Open Food Facts, precio en varias enseignes o historial. Las demás: noindex y fuera del sitemap.
    const rica = !!(p[7] && OFF[p[7]]) || sieci.length > 1 || seriesHistorial(HIST, p[6]).length > 0
    out.push({ path: RUTA.get(p), title: tytul, section: 'produits', realne: true, sinMarca: true, noindex: !rica,
      crumbs: [['Catalogue', 'produits/'], [c.n, `produits/${c.s}/`], [s.n, `produits/${c.s}/${s.s}/`]],
      description: `${nombre} : ${sieci.length > 1 ? `de ${eur(min.cena)} (${min.n}) à ${eur(max.cena)} (${max.n})` : `${eur(min.cena)} ${lokal(min.n)}`}. Comparaison des prix en supermarché.`,
      head: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>${skrypty(home)}`,
      html: `<div class="sheet-head">${p[8] ? `<figure class="kt-photo"><img src="${esc(p[8])}" alt="${esc(p[0])}" width="180" height="180" decoding="async" onerror="this.onerror=null;this.src='${home}iconos/${IKONY[c.s] || 'koszyk'}.svg';this.parentNode.classList.add('kt-photo-ph')"></figure>` : `<figure class="kt-photo kt-photo-ph"><img src="${home}iconos/${IKONY[c.s] || 'koszyk'}.svg" width="180" height="180" alt=""></figure>`}<div><h1>${esc(p[0])}</h1>
      <p class="lede">${p[1] ? `${esc(p[1])} · ` : ''}${esc(s.n)}${p[7]||p[11]?.ean ? ` · <span class="kt-ean">EAN ${esc(p[7]||p[11].ean)}</span>` : ''}</p>
      ${p[11]?`<p class="note">Prix publié sur le <a href="${esc(p[11].origin)}" rel="noopener">site officiel de ${esc(p[11].chain)}</a>, consulté le ${data(p[11].date)}. ${esc(p[11].note)}${p[11].until?' · Date de fin annoncée : '+data(p[11].until):''}</p>`:p[7]||p[13]?'':'<p class="note">Relevé par catégorie, sans code-barres. La variété, le calibre ou l’origine peuvent différer. Une unité dans votre liste correspond au poids ou au nombre indiqué ci-dessus.</p>'}
      <p class="kt-verdict">${sieci.length > 1 ? `Le moins cher ${lokal(min.n).replace(/^(\S+) (.*)$/, '$1 <b>$2</b>')} : <b class="etq">${eur(min.cena)}</b>${max.cena > min.cena ? `, soit <span class="etq-ahorro">${eur(max.cena - min.cena)} (${Math.round((max.cena - min.cena) / max.cena * 100)}\u00a0%) de moins</span> que ${esc(lokal(max.n))}` : ''}.` : `Prix ${lokal(min.n).replace(/^(\S+) (.*)$/, '$1 <b>$2</b>')} : <b class="etq">${eur(min.cena)}</b>. Pour l’instant, nous ne connaissons le prix que dans cette enseigne.`}</p>
      ${rango}
      <p class="lst-row"><button type="button" class="lst-add" data-dodaj data-id="${esc(id)}" data-n="${esc(nombre)}" aria-pressed="false" aria-label="Ajouter à la liste : ${esc(nombre)}">Ajouter à la liste</button> <button type="button" class="ul-add" data-ulub data-id="${esc(id)}" data-n="${esc(nombre)}" data-h="${esc(RUTA.get(p))}" aria-pressed="false" aria-label="Favoris : ${esc(nombre)}">Favoris</button> <a class="lst-link" href="${home}liste/">Voir la liste</a></p></div></div>
      <h2>Prix dans les enseignes</h2>
      <table class="rank kt-sheet"><thead><tr><th>#</th><th>Enseigne</th><th>Prix</th><th>Prix ${par || 'unitaire'}</th><th>Écart</th><th></th></tr></thead><tbody>
      ${sieci.map((x, i) => `<tr data-siec="${esc(x.n)}"${i === 0 && sieci.length > 1 ? ' class="kt-win"' : ''}${sieci.length > 1 ? ` style="--w:${Math.round(x.cena / max.cena * 100)}%"` : ''}><td>${i + 1}</td><td>${brandIcon(x.n, home)}${esc(x.n)}${x.url ? `<small style="display:block">Site officiel · ${data(x.date)}</small>` : x.date ? `<small style="display:block"><a href="${home}magasins/${Number(x.magasin)}/">${esc(x.ville)} · ${data(x.date)}</a></small>` : ''}</td><td>${x.przed && x.przed > x.cena ? `<s>${eur(x.przed)}</s> ` : ''}<b>${eur(x.cena)}</b>${x.przed && x.przed > x.cena ? ' <em class="kt-promo">promotion</em>' : ''}</td><td>${x.jedn ? `${eur(x.jedn)}/${u}` : '–'}</td><td>${i === 0 ? (sieci.length > 1 ? 'le moins cher' : '–') : `+${eur(x.cena - min.cena)}`}</td><td>${x.url ? `<a class="kt-go" href="${esc(x.url)}" target="_blank" rel="nofollow noopener">Voir sur le site →</a>` : ''}</td></tr>`).join('')}
      </tbody></table>
      ${historialFicha(HIST, p[6])}
      ${p[9]?.length > sieci.length ? `<details class="kt-releves"><summary>Voir les ${p[9].length} magasins observés</summary><ul>${p[9].map(([k,v])=>`<li><a href="${home}magasins/${v[6]}/">${esc(D.cadenas[k].n)} · ${esc(v[5])}</a> · ${data(v[4])} · <strong>${eur(v[0])}</strong></li>`).join('')}</ul></details>` : ''}
      <p class="note">${p[11]?'Le tarif peut dépendre du point de vente.':'Prix des sites des enseignes, consultés à la date indiquée.'} Les prix sont indicatifs et peuvent varier selon le magasin et la ville. ${p[7] ? 'Le même produit est reconnu d’une enseigne à l’autre grâce à son code-barres.' : p[13]?'Le même produit est reconnu grâce à la référence commune de ces enseignes.':p[11]?'Référence du site de l’enseigne, sans rapprochement automatique par nom.':'Cette référence est propre à ce magasin.'}</p>
      ${taniej.length ? `<h2>Moins cher : produits similaires</h2><p>Produits similaires de la même catégorie, moins chers ${par}.</p><ul class="kt-taniej">${taniej.map(x => `<li><a href="${home}${RUTA.get(x.p)}">${esc(x.p[0])}${x.p[1] && !x.p[0].includes(x.p[1]) ? ` <small>${esc(x.p[1])}</small>` : ''}</a><span class="kt-t-siec">${brandIcon(D.cadenas[x.j.k].n, home)}${esc(D.cadenas[x.j.k].n)}</span><span class="kt-t-cena"><b>${eur(x.j.jedn)}/${u}</b><em>${x.pct}\u00a0% moins cher ${par}</em></span></li>`).join('')}</ul>` : ''}
      ${equivalentes.length ? `<h2>Équivalents en marque de distributeur</h2><p>${esc(fila.nombre)} : la référence la moins chère ${par} de chaque marque d’enseigne. <a href="${home}prix/marques-distributeur/#${fila.slug}">Voir la comparaison complète</a>.</p>${tarjetas(equivalentes.map(x => x.p), home)}` : ''}
      ${sklad(p[7], p[4])}
      ${podobne.length ? `<h2>Produits similaires</h2>${tarjetas(podobne, home)}` : ''}
      <p class="pill-links"><a href="${home}produits/${c.s}/${s.s}/">Tout le rayon ${esc(s.n)} →</a><a href="${home}produits/${c.s}/">${esc(c.n)} →</a></p>` })
  }

  // Índice mensual del panier y réduflation, a partir del historial (historial.mjs). Con menos de dos meses: noindex.
  {
    const home = '../../'
    const etiquetas = HIST.meses.map(mesCorto)
    const mesLargo = ym => new Date(ym + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    const total = indicePanier(HIST)
    const porCadena = HIST.cadenas.map(n => ({ n, ...indicePanier(HIST, { cadena: n }) })).filter(x => x.valores.filter(v => v != null).length >= 2)
      .sort((a, b) => b.pares.reduce((s, v) => s + v, 0) - a.pares.reduce((s, v) => s + v, 0)).slice(0, 3)
    const puntos = v => v.map((x, i) => [i, x]).filter(([, x]) => x != null)
    const listo = puntos(total.valores).length >= 2
    const ult = listo ? puntos(total.valores).at(-1) : null
    const metodo = `<h2>Méthode</h2><p>Chaque mois, nous gardons le dernier relevé de prix de chaque produit. L’indice compare chaque mois au précédent : pour les produits vendus les deux mois dans la même enseigne et dans le même format, nous calculons la moyenne géométrique des variations de prix, puis nous enchaînons les mois (base 100 en ${HIST.meses.length ? mesLargo(HIST.meses[0]) : 'premier mois'}). Un mois n’est publié qu’avec au moins ${MIN_PARES} produits comparables. Les variations de plus du double ou de moins de la moitié sont écartées, car il s’agit presque toujours d’erreurs de relevé.</p>`
    out.push({ path: 'prix/indice-panier/', title: 'Indice mensuel des prix du panier', section: 'prix', realne: true, crumbs: [['Prix', 'prix/']], noindex: !listo,
      description: listo ? `Indice des prix du panier en supermarché : ${String(ult[1]).replace('.', ',')} en ${mesLargo(HIST.meses[ult[0]])} (base 100 en ${mesLargo(HIST.meses[0])}).` : 'Indice mensuel des prix du panier en supermarché, calculé à partir de nos relevés : bientôt disponible.',
      html: `<h1>Indice mensuel des prix du panier</h1>
      ${listo ? `<p class="lede">En ${mesLargo(HIST.meses[ult[0]])}, l’indice est à <b>${String(ult[1]).replace('.', ',')}</b> (base 100 en ${mesLargo(HIST.meses[0])}) : ${ult[1] >= 100 ? `les prix ont augmenté de ${String(Math.round((ult[1] - 100) * 10) / 10).replace('.', ',')}\u00a0%` : `les prix ont baissé de ${String(Math.round((100 - ult[1]) * 10) / 10).replace('.', ',')}\u00a0%`} sur la période, à produits identiques.</p>
      ${grafico([{ nombre: 'Toutes enseignes', puntos: puntos(total.valores) }, ...porCadena.map(x => ({ nombre: x.n, puntos: puntos(x.valores) }))], etiquetas, { titulo: 'Indice des prix du panier par mois (base 100)', fmt: v => v.toLocaleString('fr-FR'), base: 100, id: 'idx' })}
      <p class="note">Nombre de produits comparés : ${total.pares.slice(1).map((n, i) => `${etiquetas[i + 1]} : ${n.toLocaleString('fr-FR')}`).join(' · ')}.</p>`
      : `<p class="lede">L’indice sera publié dès que nous aurons au moins deux mois de relevés comparables. Premier mois enregistré : ${HIST.meses.length ? mesLargo(HIST.meses[0]) : 'aucun pour l’instant'}.</p>`}
      ${metodo}${zrodla()}` })

    const casos = reduflation(HIST)
    const porId = new Map(D.productos.map(p => [p[6], p]))
    const conFicha = casos.filter(c => porId.has(c.id)).slice(0, 200)
    const fmtQ = (q, u) => u === 'piece' ? `${q.toLocaleString('fr-FR')} pièce${q > 1 ? 's' : ''}` : u === 'l' ? (q >= 1000 ? `${(q / 1000).toLocaleString('fr-FR')} l` : `${q} ml`) : (q >= 1000 ? `${(q / 1000).toLocaleString('fr-FR')} kg` : `${q} g`)
    out.push({ path: 'prix/reduflation/', title: 'Réduflation : les produits qui rétrécissent', section: 'prix', realne: true, crumbs: [['Prix', 'prix/']], noindex: HIST.meses.length < 2 || !conFicha.length,
      description: conFicha.length ? `Réduflation (shrinkflation) : ${liczba(conFicha.length, 'produit dont le format a diminué', 'produits dont le format a diminué')} sans baisse de prix équivalente.` : 'Réduflation (shrinkflation) : les produits dont la quantité diminue sans baisse de prix équivalente, repérés grâce à nos relevés mensuels.',
      html: `<h1>Réduflation : les produits qui rétrécissent</h1>
      <p class="lede">La réduflation (ou <i lang="en">shrinkflation</i>) consiste à réduire la quantité d’un produit sans baisser son prix d’autant. Le prix au kilo ou au litre augmente sans que cela se voie sur l’étiquette.</p>
      ${conFicha.length ? `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th><th scope="col">Mois</th><th scope="col">Format</th><th scope="col">Prix</th><th scope="col">Hausse cachée</th></tr></thead><tbody>${conFicha.map(c => { const p = porId.get(c.id); return `<tr><th scope="row"><a href="${home}${RUTA.get(p)}">${esc(p[0])}</a></th><td>${etiquetas[c.mesAntes]} → ${etiquetas[c.mes]}</td><td>${fmtQ(c.q0, p[4])} → <b>${fmtQ(c.q1, p[4])}</b></td><td>${eur(c.p0)} → ${eur(c.p1)}</td><td><b>+${String(c.alza).replace('.', ',')}\u00a0%</b> ${PAR[p[4]] || ''}</td></tr>` }).join('')}</tbody></table></div>`
      : `<p>${HIST.meses.length < 2 ? `Nous enregistrons les formats et les prix chaque mois depuis ${HIST.meses.length ? mesLargo(HIST.meses[0]) : 'peu'} : la liste apparaîtra ici dès que nous pourrons comparer deux mois.` : 'Aucun cas détecté dans nos relevés pour le moment.'}</p>`}
      <h2>Méthode</h2><p>Pour chaque produit, nous comparons le format (déduit du prix et du prix à l’unité affichés par l’enseigne) d’un mois sur l’autre. Un produit apparaît ici quand son format diminue d’au moins 3\u00a0% et que son prix le plus bas entre enseignes ne baisse pas d’autant. La « hausse cachée » est l’augmentation du prix au kilo, au litre ou à la pièce. Vérifiez sur l’emballage : un changement de recette ou de gamme peut aussi expliquer un nouveau format.</p>${zrodla()}` })
  }
  // Marques de distributeur: por tipo de producto, la referencia propia más barata (por unidad) de cada grupo (marques.mjs).
  {
    const home = '../../'
    const { grupos, r } = resumenMarques(MDD)
    const ranking = grupos.slice().sort((a, b) => r[b].gana - r[a].gana || r[a].ecart - r[b].ecart)
    const fam = n => FAMILLES.find(f => f.n === n)
    const ausentes = FAMILLES.filter(f => !grupos.includes(f.n)).map(f => f.n)
    const celda = (t, n, min) => {
      const x = t.fam[n]
      if (!x) return '<td class="kt-no">–</td>'
      return `<td data-s="${esc(n)}"${x.jedn === min ? ' class="kt-best"' : ''}><b>${eur(x.jedn)}</b><small><a href="${home}${RUTA.get(x.p)}">${esc(x.p[0].length > 46 ? x.p[0].slice(0, 45) + '…' : x.p[0])}</a></small><small>${esc(x.p[1] || '')} · ${eur(x.cena)} · ${esc(D.cadenas[x.k].n)}</small></td>`
    }
    out.push({ path: 'prix/marques-distributeur/', title: 'Marques de distributeur : quelle enseigne est la moins chère', section: 'prix', realne: true, crumbs: [['Prix', 'prix/']],
      description: MDD.length ? `Marques de distributeur comparées sur ${liczba(MDD.length, 'type de produit', 'types de produits')} : ${grupos.join(', ')}. Prix au kilo, au litre ou à la pièce.` : 'Comparaison des marques de distributeur des supermarchés : prix au kilo, au litre ou à la pièce des produits de base.',
      noindex: !MDD.length,
      html: `<h1>Marques de distributeur : où est-ce le moins cher</h1>
      <p class="lede">Pour chaque type de produit, nous retenons la référence la moins chère <b>à l’unité</b> parmi les marques propres de chaque groupe : Marque Repère et ses gammes chez E.Leclerc, Auchan, Casino, Aldi, Lidl, Netto… Les gammes bio sont exclues pour comparer des produits équivalents.</p>
      ${MDD.length ? `<h2>Qui gagne le plus souvent</h2><ol class="kt-rank">${ranking.map(n => `<li><b>${esc(n)}</b> <span>la moins chère pour ${liczba(r[n].gana, 'type', 'types')} sur ${r[n].tipos}${r[n].ecart ? ` · en moyenne ${r[n].ecart}\u00a0% au-dessus de la moins chère` : ''}</span></li>`).join('')}</ol>
      <h2>Prix à l’unité par type de produit</h2>
      <div class="kt-wrap"><table class="kt kt-mw"><thead><tr><th scope="col">Type de produit</th>${grupos.map(n => `<th scope="col"><span>${esc(n)}</span><small>${esc(fam(n).marques.slice(0, 3).join(', '))}${fam(n).marques.length > 3 ? '…' : ''}</small></th>`).join('')}</tr></thead><tbody>
      ${MDD.map(t => { const min = Math.min(...Object.values(t.fam).map(x => x.jedn)); return `<tr id="${t.slug}"><th scope="row">${esc(t.nombre)}<small>${PAR[t.unidad] || t.unidad}</small></th>${grupos.map(n => celda(t, n, min)).join('')}</tr>` }).join('')}</tbody></table></div>
      <h2>Marques prises en compte</h2><ul>${grupos.map(n => `<li><b>${esc(n)}</b> : ${esc(fam(n).marques.join(', '))} (vendues ${esc(fam(n).cadenas.filter(c => D.cadenas.some(x => x.n === c)).join(', '))})</li>`).join('')}</ul>
      ${ausentes.length ? `<p class="note">${esc(ausentes.join(', '))} : nous n’avons pas encore de prix relevés pour ces enseignes. Leurs marques apparaîtront ici dès qu’ils seront disponibles.</p>` : ''}
      <p class="note">Une marque est reconnue par le début du nom du produit, et seulement quand une enseigne de son groupe la vend. Les formats peuvent différer : comparez le prix au kilo ou au litre. Les prix extrêmes (moins de 30\u00a0% ou plus de trois fois le prix médian du type) sont écartés, car il s’agit souvent d’un autre produit ou d’une erreur de relevé.</p>` : '<p>La comparaison arrive bientôt.</p>'}${zrodla()}` })
  }
  return out
}

let cache = null
export const katalogPages = () => (cache ||= strony())
export const KATALOG_COUNT = D ? katalogPages().length : 0
// Para la sección «Enseignes» (sections.mjs): datos del catálogo, rutas de las fichas e iconos de categoría.
export { D as KATALOG, RUTA, ikona, JEDN, MDD }
