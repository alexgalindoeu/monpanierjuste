// Sección «Guides et actualités»: artículos en Markdown (poradniki/articulos/*.md) → páginas, feed RSS y sitemaps.
//
// Este módulo es PURO respecto al catálogo: lo recibe por parámetro (K) y no importa katalog.mjs (que tarda minutos).
// poradniki-sitio.mjs lo enlaza con el catálogo real; test-poradniki.mjs lo prueba con uno de mentira.
// Guía para escribir artículos: poradniki/LEEME.md.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { markdownAHtml, parsearFrontmatter, slugify } from './markdown.mjs'
import { crearBloques, fechaFr } from './poradniki-bloques.mjs'
import { BASE_URL, urlAbsoluta, NOMBRE, IMAGEN_OG } from './seo.mjs'

// ───────── Configuración editable ─────────
export const CATEGORIAS = [
  { slug: 'actualites', nombre: 'Actualités', noticia: true,
    desc: 'Les dernières nouvelles sur les prix, les promotions et les changements dans les magasins : en bref et avec les données à jour de notre catalogue.' },
  { slug: 'enseignes', nombre: 'Enseignes',
    desc: 'Ce qui distingue les enseignes, comment fonctionnent leurs promotions et ce qu’il faut savoir avant de faire ses courses.' },
  { slug: 'ou-moins-cher', nombre: 'Où moins cher',
    desc: 'Où acheter moins cher le lait, le beurre, les œufs et les autres produits de base ? Des classements d’enseignes fondés sur les prix de notre catalogue.' },
  { slug: 'conseils-achat', nombre: 'Conseils d’achat',
    desc: 'Comment comparer les prix, lire les étiquettes et organiser ses courses pour dépenser moins sans renoncer à la qualité.' },
  { slug: 'economie-en-bref', nombre: 'L’économie en bref',
    desc: 'Inflation, réduflation, TVA sur l’alimentation et indice des prix expliqués simplement, avec des exemples du budget familial.' }
]
export const RUTA_SECCION = 'guides/'
export const POR_PAGINA = 9           // artículos por página en listados
export const MAX_FEED = 30            // artículos en el feed RSS
export const DESTACADOS = 3           // máximo de destacados en la portada de la sección
export const PALABRAS_INDICE = 450    // desde este tamaño (y con 3+ secciones h2) se genera un índice automático
export const AUTOR_POR_DEFECTO = 'La rédaction d’On achète quoi ?'
export const MAX_TITULO = 60          // <title> completo
export const MAX_DESCRIPCION = 160
const RESERVADOS = new Set(['theme', 'page', 'img', 'feed.xml'])
const CLAVES = new Set(['titulo', 'slug', 'fecha', 'actualizado', 'autor', 'categoria', 'etiquetas', 'resumen', 'meta_titulo',
  'imagen', 'imagen_alt', 'productos', 'categorias', 'cadenas', 'destacado', 'indice', 'borrador'])

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replaceAll('<', '\\u003c')}</script>`
const homeDe = path => '../'.repeat(path.split('/').length - 1)
const tituloSeo = t => t.length + 3 + NOMBRE.length <= MAX_TITULO ? `${t} | ${NOMBRE}` : t
const fechaValida = f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(new Date(f + 'T12:00:00')) && new Date(f + 'T12:00:00').toISOString().slice(0, 10) === f
const lista = v => v === undefined || v === '' ? [] : Array.isArray(v) ? v.map(String) : [String(v)]
const maxFecha = (a, b) => a > b ? a : b

// ───────── Lectura de disco ─────────
// Devuelve [{archivo, datos, cuerpo}] de todos los .md de la carpeta (LEEME.md no está aquí: vive en poradniki/).
export function leerArticulos(dir) {
  return readdirSync(dir).filter(f => f.endsWith('.md')).sort().map(archivo => {
    const texto = readFileSync(join(dir, archivo), 'utf8')
    try {
      const { datos, cuerpo } = parsearFrontmatter(texto)
      if (!datos) throw Error('falta el bloque de frontmatter (--- … ---) al principio del archivo')
      return { archivo, datos, cuerpo }
    } catch (e) { throw Error(`${archivo}: ${e.message}`) }
  })
}

// ───────── Validación de un artículo ─────────
// Devuelve {a, errores}. Los errores de un artículo publicado detienen la generación; los de un borrador solo avisan.
function normalizar(raw, { hoy, K }) {
  const d = raw.datos, errores = [], e = m => errores.push(m)
  for (const k of Object.keys(d)) if (!CLAVES.has(k)) e(`clave desconocida «${k}» (válidas: ${[...CLAVES].join(', ')})`)
  const texto = (k, req = true) => { const v = d[k]; if (v === undefined || v === '') { if (req) e(`falta «${k}»`); return '' } if (typeof v !== 'string') { e(`«${k}» debe ser un texto`); return '' } return v.trim() }
  const titulo = texto('titulo'), resumen = texto('resumen')
  const borrador = d.borrador === true
  if (d.borrador !== undefined && typeof d.borrador !== 'boolean') e('«borrador» debe ser true o false')
  const fecha = texto('fecha')
  if (fecha && !fechaValida(fecha)) e(`«fecha» debe ser AAAA-MM-DD válida (hay «${fecha}»)`)
  const actualizado = texto('actualizado', false)
  if (actualizado && !fechaValida(actualizado)) e(`«actualizado» debe ser AAAA-MM-DD válida (hay «${actualizado}»)`)
  if (fechaValida(fecha) && fechaValida(actualizado) && actualizado < fecha) e('«actualizado» es anterior a «fecha»')
  const slug = texto('slug', false) || slugify(titulo)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) e(`«slug» solo admite minúsculas, cifras y guiones (hay «${slug}»)`)
  if (RESERVADOS.has(slug) || CATEGORIAS.some(c => c.slug === slug)) e(`el slug «${slug}» está reservado (categoría o ruta de la sección)`)
  const cat = CATEGORIAS.find(c => c.slug === d.categoria)
  if (!cat) e(`«categoria» debe ser una de: ${CATEGORIAS.map(c => c.slug).join(', ')} (hay «${d.categoria ?? ''}»)`)
  const metaTitulo = texto('meta_titulo', false)
  const tSeo = metaTitulo || tituloSeo(titulo)
  if (tSeo.length > MAX_TITULO) e(`el título SEO mide ${tSeo.length} caracteres (máx. ${MAX_TITULO}); acorta «titulo» o escribe un «meta_titulo» más corto`)
  if (resumen.length > MAX_DESCRIPCION) e(`«resumen» mide ${resumen.length} caracteres (máx. ${MAX_DESCRIPCION})`)
  if (resumen && resumen.length < 50) e(`«resumen» es demasiado corto (${resumen.length}; mínimo 50): sale como descripción en Google`)
  const imagen = texto('imagen', false), imagenAlt = texto('imagen_alt', false)
  if (imagen && !imagenAlt) e('si hay «imagen», falta «imagen_alt» (texto alternativo)')
  const etiquetas = lista(d.etiquetas).map(n => ({ nombre: n.trim(), slug: slugify(n) }))
  if (etiquetas.some(t => !t.slug)) e('hay una etiqueta vacía o sin letras')
  const productos = lista(d.productos), categorias = lista(d.categorias), cadenas = lista(d.cadenas)
  if (K) {
    for (const p of productos) if (!K.basicos.some(b => b.slug === p)) e(`producto «${p}» no existe (ver prix/ ; slugs válidos: ${K.basicos.map(b => b.slug).join(', ')})`)
    for (const c of categorias) if (!K.cats.some(x => x.s === c)) e(`categoría de catálogo «${c}» no existe (válidas: ${K.cats.map(x => x.s).join(', ')})`)
    for (const c of cadenas) if (!K.cadenas.some(x => slugify(x.n) === slugify(c))) e(`cadena «${c}» no existe (válidas: ${K.cadenas.map(x => x.n).join(', ')})`)
  }
  for (const k of ['destacado', 'indice']) if (d[k] !== undefined && typeof d[k] !== 'boolean') e(`«${k}» debe ser true o false`)
  const a = { archivo: raw.archivo, titulo, tituloSeo: tSeo, resumen, slug, fecha: fechaValida(fecha) ? fecha : hoy, actualizado: fechaValida(actualizado) ? actualizado : '',
    autor: texto('autor', false) || AUTOR_POR_DEFECTO, autorEsPersona: !!d.autor, categoria: cat || CATEGORIAS[0], etiquetas, imagen, imagenAlt,
    productos, categorias, cadenas, destacado: d.destacado === true, indice: d.indice, borrador, cuerpo: raw.cuerpo }
  a.programado = !borrador && a.fecha > hoy
  return { a, errores }
}

// ───────── Construcción de la sección ─────────
// opciones: { raws, hoy:'AAAA-MM-DD', K (catálogo o null), rutaProducto, storePath, brandIcon, existeImagen(nombre),
//             incluirBorradores (solo vista previa local; nunca en build.mjs) }
export function construirSeccion(opciones) {
  const { raws, hoy, K = null, incluirBorradores = false } = opciones
  const existeImagen = opciones.existeImagen || (() => true)
  const storePath = opciones.storePath || (n => 'enseignes/' + slugify(n) + '/')
  const avisos = []

  // 1) metadatos y validación
  const todos = []
  for (const raw of raws) {
    const { a, errores } = normalizar(raw, { hoy, K })
    if (a.imagen && !/^[\w.-]+\.(jpe?g|png|webp|gif|svg)$/i.test(a.imagen)) errores.push(`«imagen» debe ser un nombre de archivo de poradniki/img/ (hay «${a.imagen}»)`)
    else if (a.imagen && !existeImagen(a.imagen)) errores.push(`la imagen «${a.imagen}» no existe en poradniki/img/`)
    if (errores.length) {
      const msg = errores.map(m => `  - ${m}`).join('\n')
      if (!a.borrador) throw Error(`Artículo ${raw.archivo}:\n${msg}`)
      avisos.push(`Borrador ${raw.archivo}:\n${msg}`)
    }
    todos.push(a)
  }
  const vistos = new Map()
  for (const a of todos) {
    const previo = vistos.get(a.slug)
    if (previo) throw Error(`Slug repetido «${a.slug}» en ${previo.archivo} y ${a.archivo}`)
    vistos.set(a.slug, a)
  }
  const borradores = todos.filter(a => a.borrador), programados = todos.filter(a => a.programado)
  const publicados = todos.filter(a => !a.borrador && !a.programado)
  const visibles = incluirBorradores ? todos : publicados
  const orden = (x, y) => y.fecha.localeCompare(x.fecha) || x.titulo.localeCompare(y.titulo, 'fr')
  visibles.sort(orden); publicados.sort(orden)

  // 2) HTML del cuerpo
  for (const a of visibles) {
    const home = '../../'
    const usos = { cadenas: new Set(a.cadenas), productos: new Set(a.productos), vivo: false }
    const bloque = K ? crearBloques({ K, home, usos, rutaProducto: opciones.rutaProducto || (() => 'produits/'), storePath, brandIcon: opciones.brandIcon }) : () => { throw Error('no hay catálogo para rellenar bloques de datos') }
    const enlace = href => {
      const m = /^art:([a-z0-9-]+)$/.exec(href)
      if (m) {
        if (!(a.borrador || a.programado ? vistos.has(m[1]) : publicados.some(x => x.slug === m[1])))
          throw Error(`enlace «${href}»: ese artículo no existe o no está publicado`)
        return { href: `${home}${RUTA_SECCION}${m[1]}/`, externo: false }
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(href)) { const r = enlaceExterno(href); return r }
      if (href.startsWith('//')) throw Error(`enlace «${href}»: no uses // (escribe https://…)`)
      if (href.startsWith('#')) return { href, externo: false }
      return { href: home + href.replace(/^\//, ''), externo: false } // rutas del sitio: «prix/lait-demi-ecreme/» o «/prix/lait-demi-ecreme/»
    }
    const imagen = src => {
      if (!/^[\w.-]+\.(jpe?g|png|webp|gif|svg)$/i.test(src)) throw Error(`imagen «${src}»: usa solo un nombre de archivo de poradniki/img/ (sin URL ni carpetas)`)
      if (!existeImagen(src)) throw Error(`imagen «${src}» no existe en poradniki/img/`)
      return `${home}${RUTA_SECCION}img/${src}`
    }
    try {
      const r = markdownAHtml(a.cuerpo, { bloque, imagen, enlace })
      Object.assign(a, { html: r.html, titulos: r.titulos, palabras: r.palabras, usos })
    } catch (e) { throw Error(`Artículo ${a.archivo}: ${e.message}`) }
    if (a.palabras < 5) throw Error(`Artículo ${a.archivo}: el cuerpo está vacío`)
    a.minutos = Math.max(1, Math.round(a.palabras / 200))
    // Con bloques de datos vivos el contenido cambia cada semana: la «fecha de modificación» es la de los datos.
    a.modificado = usos.vivo && K ? maxFecha(a.actualizado || a.fecha, K.fecha) : (a.actualizado || a.fecha)
    a.ruta = `${RUTA_SECCION}${a.slug}/`
  }

  // 3) agrupaciones
  const porCategoria = CATEGORIAS.map(c => ({ ...c, items: visibles.filter(a => a.categoria === c) })).filter(c => c.items.length)
  const etiquetas = new Map()
  for (const a of visibles) for (const t of a.etiquetas) {
    if (!etiquetas.has(t.slug)) etiquetas.set(t.slug, { slug: t.slug, nombre: t.nombre, items: [] })
    const e = etiquetas.get(t.slug)
    if (!e.items.includes(a)) e.items.push(a)
  }

  // 4) páginas
  const pages = []
  const base = { section: 'poradniki', realne: true, sinMarca: true }
  const miga = (path, nombre) => ({ '@type': 'ListItem', position: 0, name: nombre, item: urlAbsoluta(path) })
  const breadcrumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((x, i) => ({ ...x, position: i + 1 })) })
  const fechaTag = (iso, etiqueta = '') => `<time datetime="${iso}">${etiqueta}${fechaFr(iso)}</time>`
  const marcaRobocza = a => a.borrador || a.programado ? `<span class="pd-robocza">${a.borrador ? 'Brouillon' : 'Programmé'}</span> ` : ''

  const tarjeta = (a, home, grande = false) => `<li class="pd-card${grande ? ' pd-card-grande' : ''}">`
    + (a.imagen ? `<a class="pd-card-img" href="${home}${a.ruta}" tabindex="-1" aria-hidden="true"><img src="${home}${RUTA_SECCION}img/${esc(a.imagen)}" alt="" loading="lazy"></a>` : '')
    + `<p class="pd-card-cat">${marcaRobocza(a)}<a href="${home}${RUTA_SECCION}${a.categoria.slug}/">${esc(a.categoria.nombre)}</a></p>`
    + `<h3><a href="${home}${a.ruta}">${esc(a.titulo)}</a></h3><p class="pd-card-res">${esc(a.resumen)}</p>`
    + `<p class="pd-meta">${fechaTag(a.fecha)} · ${a.minutos} min de lecture</p></li>`

  const navegacion = (home, actual) => `<nav class="pd-cats" aria-label="Catégories"><a href="${home}${RUTA_SECCION}"${actual === '' ? ' aria-current="page"' : ''}>Les plus récents</a>`
    + porCategoria.map(c => `<a href="${home}${RUTA_SECCION}${c.slug}/"${actual === c.slug ? ' aria-current="page"' : ''}>${esc(c.nombre)}</a>`).join('') + '</nav>'

  // Listado paginado genérico (portada, categoría, tema). Página 1 = ruta base; las demás = base + page/N/.
  function listado({ ruta, items, h1, lede, titulo, descripcion, actual, crumbs, migas, noindex = false, extraPrimera = '' }) {
    const total = Math.max(1, Math.ceil(items.length / POR_PAGINA))
    for (let n = 1; n <= total; n++) {
      const path = n === 1 ? ruta : `${ruta}page/${n}/`
      const home = homeDe(path)
      const trozo = items.slice((n - 1) * POR_PAGINA, n * POR_PAGINA)
      const sufijo = n > 1 ? ` (page ${n})` : ''
      const pager = total > 1 ? `<nav class="pd-pager" aria-label="Pages">${n > 1 ? `<a rel="prev" href="${home}${n === 2 ? ruta : `${ruta}page/${n - 1}/`}">← Plus récents</a>` : '<span></span>'}<span>Page ${n} sur ${total}</span>${n < total ? `<a rel="next" href="${home}${ruta}page/${n + 1}/">Plus anciens →</a>` : '<span></span>'}</nav>` : ''
      pages.push({ ...base, path, title: tituloSeo(titulo + sufijo), noindex,
        description: (descripcion + (n > 1 ? ` Page ${n}.` : '')).slice(0, MAX_DESCRIPCION), crumbs: crumbs,
        head: migas ? ld(breadcrumbLd(migas(n))) : '',
        html: `<div class="pd-lista"><h1>${esc(h1)}${n > 1 ? ` <small>page ${n}</small>` : ''}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${navegacion(home, actual)}`
          + (n === 1 ? extraPrimera.replaceAll('{home}', home) : '')
          + (trozo.length ? `<ul class="pd-grid">${trozo.map(a => tarjeta(a, home)).join('')}</ul>` : '<p>Les premiers articles arrivent bientôt.</p>')
          + `${pager}<p class="note pd-rss">Envie de rester informé ? <a href="${home}${RUTA_SECCION}feed.xml">Abonnez-vous au flux RSS</a>.</p></div>` })
    }
  }

  // Portada de la sección
  const destacados = visibles.filter(a => a.destacado).slice(0, DESTACADOS)
  listado({
    ruta: RUTA_SECCION, items: visibles, h1: 'Guides et actualités', actual: '',
    lede: 'Conseils d’achat, comparaisons de prix et explications simples sur l’inflation. Les chiffres de notre catalogue sont mis à jour chaque semaine.',
    titulo: 'Guides et actualités sur les prix',
    descripcion: 'Guides d’achat, actualités des magasins et explications sur l’inflation. Voyez où acheter moins cher et comment ne pas payer trop.',
    migas: () => [miga('', 'Accueil'), miga(RUTA_SECCION, 'Guides')],
    extraPrimera: destacados.length ? `<section aria-labelledby="pd-wyr"><h2 id="pd-wyr">À la une</h2><ul class="pd-grid pd-grid-wyr">${destacados.map(a => tarjeta(a, '{home}', true)).join('')}</ul></section><h2>Les plus récents</h2>` : ''
  })
  for (const c of porCategoria) listado({
    ruta: `${RUTA_SECCION}${c.slug}/`, items: c.items, h1: c.nombre, lede: esc(c.desc), actual: c.slug,
    titulo: `${c.nombre} : guides et actualités`, descripcion: c.desc, crumbs: [['Guides', RUTA_SECCION]],
    migas: () => [miga('', 'Accueil'), miga(RUTA_SECCION, 'Guides'), miga(`${RUTA_SECCION}${c.slug}/`, c.nombre)]
  })
  for (const t of etiquetas.values()) listado({
    ruta: `${RUTA_SECCION}theme/${t.slug}/`, items: t.items, h1: `Thème : ${t.nombre}`, actual: null, noindex: true,
    lede: `Articles sur le thème « ${esc(t.nombre)} ».`, titulo: `Thème : ${t.nombre}`, descripcion: `Articles sur le thème ${t.nombre} : guides et actualités sur les prix en magasin.`,
    crumbs: [['Guides', RUTA_SECCION]]
  })

  // Artículos
  const catalogo = {
    producto: slug => { const b = K?.basicos.find(x => x.slug === slug); return { href: `prix/${slug}/`, texto: b ? `Prix ${b.gen}` : slug } },
    categoria: s => ({ href: `produits/${s}/`, texto: K?.cats.find(c => c.s === s)?.n || s }),
    cadena: n => ({ href: storePath(K?.cadenas.find(c => slugify(c.n) === slugify(n))?.n || n), texto: K?.cadenas.find(c => slugify(c.n) === slugify(n))?.n || n })
  }
  const relacionados = a => {
    const puntos = x => (x.categoria === a.categoria ? 2 : 0)
      + x.etiquetas.filter(t => a.etiquetas.some(u => u.slug === t.slug)).length
      + [...x.usos.productos].filter(p => a.usos.productos.has(p)).length + [...x.usos.cadenas].filter(c => a.usos.cadenas.has(c)).length
    const otros = visibles.filter(x => x !== a)
    return otros.map(x => ({ x, p: puntos(x) })).sort((u, v) => v.p - u.p || orden(u.x, v.x)).slice(0, 3).map(u => u.x)
  }
  for (const a of visibles) {
    const home = '../../', c = a.categoria
    const url = urlAbsoluta(a.ruta)
    const conIndice = a.indice ?? (a.titulos.filter(t => t.nivel === 2).length >= 3 && a.palabras >= PALABRAS_INDICE)
    const refs = [...[...a.usos.productos].map(catalogo.producto), ...a.categorias.map(catalogo.categoria), ...[...a.usos.cadenas].map(catalogo.cadena)]
    const rel = relacionados(a)
    const imagenAbs = a.imagen ? `${BASE_URL}${RUTA_SECCION}img/${a.imagen}` : BASE_URL + IMAGEN_OG
    const articuloLd = { '@context': 'https://schema.org', '@type': c.noticia ? 'NewsArticle' : 'Article', headline: a.titulo.slice(0, 110), description: a.resumen,
      datePublished: a.fecha, dateModified: a.modificado, inLanguage: 'fr', image: [imagenAbs], articleSection: c.nombre, wordCount: a.palabras,
      ...(a.etiquetas.length ? { keywords: a.etiquetas.map(t => t.nombre).join(', ') } : {}),
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: a.autorEsPersona ? { '@type': 'Person', name: a.autor } : { '@type': 'Organization', name: a.autor, url: BASE_URL },
      publisher: { '@type': 'Organization', name: NOMBRE, url: BASE_URL, logo: { '@type': 'ImageObject', url: BASE_URL + IMAGEN_OG } } }
    const migas = breadcrumbLd([miga('', 'Accueil'), miga(RUTA_SECCION, 'Guides'), miga(`${RUTA_SECCION}${c.slug}/`, c.nombre), miga(a.ruta, a.titulo)])
    pages.push({ ...base, path: a.ruta, title: a.tituloSeo, description: a.resumen, ogType: 'article', image: imagenAbs, noindex: a.borrador || a.programado,
      crumbs: [['Guides', RUTA_SECCION], [c.nombre, `${RUTA_SECCION}${c.slug}/`]],
      head: ld(articuloLd) + ld(migas),
      html: `<article class="pd-articulo">${a.borrador || a.programado ? `<p class="pd-aviso-robocza">${a.borrador ? 'Brouillon : cet article n’est pas publié.' : 'Article programmé pour le ' + fechaFr(a.fecha) + '.'}</p>` : ''}
      <header class="pd-cab"><p class="pd-card-cat"><a href="${home}${RUTA_SECCION}${c.slug}/">${esc(c.nombre)}</a></p><h1>${esc(a.titulo)}</h1><p class="lede">${esc(a.resumen)}</p>
      <p class="pd-meta">${esc(a.autor)} · ${fechaTag(a.fecha, 'Publié le ')}${a.modificado > a.fecha ? ` · ${fechaTag(a.modificado, 'Mis à jour le ')}` : ''} · ${a.minutos} min de lecture</p></header>
      ${a.imagen ? `<figure class="pd-hero"><img src="${home}${RUTA_SECCION}img/${esc(a.imagen)}" alt="${esc(a.imagenAlt)}"></figure>` : ''}
      ${conIndice ? `<nav class="pd-toc" aria-label="Sommaire"><h2>Sommaire</h2><ol>${a.titulos.filter(t => t.nivel <= 3).map(t => `<li class="pd-toc-${t.nivel}"><a href="#${t.id}">${t.texto}</a></li>`).join('')}</ol></nav>` : ''}
      <div class="prose pd-body">${a.html}</div>
      ${a.usos.vivo ? '<p class="note">Les tableaux de prix sont remplis automatiquement avec les données de notre catalogue et mis à jour chaque semaine.</p>' : ''}
      ${a.etiquetas.length ? `<p class="pd-tags">Thèmes : ${a.etiquetas.map(t => `<a href="${home}${RUTA_SECCION}theme/${t.slug}/">${esc(t.nombre)}</a>`).join('')}</p>` : ''}
      ${refs.length ? `<aside class="pd-ref" aria-labelledby="pd-ref-t"><h2 id="pd-ref-t">Voir sur le site</h2><p class="pill-links">${refs.map(r => `<a href="${home}${r.href}">${esc(r.texto)} →</a>`).join('')}</p></aside>` : ''}
      ${rel.length ? `<section class="pd-podobne" aria-labelledby="pd-pod-t"><h2 id="pd-pod-t">À lire aussi</h2><ul class="pd-grid">${rel.map(x => tarjeta(x, home)).join('')}</ul></section>` : ''}
      </article>` })
  }

  // 5) feed, sitemaps
  const nuevoMod = lis => lis.reduce((m, a) => maxFecha(m, a.modificado), '0000-00-00')
  const sitemap = []
  if (publicados.length) {
    sitemap.push([RUTA_SECCION, nuevoMod(publicados)])
    for (const c of CATEGORIAS) { const it = publicados.filter(a => a.categoria === c); if (it.length) sitemap.push([`${RUTA_SECCION}${c.slug}/`, nuevoMod(it)]) }
    for (const a of publicados) sitemap.push([a.ruta, a.modificado])
    // paginación 2+ de portada y categorías (el tema es noindex y no entra)
    const extra = (ruta, n, m) => { for (let i = 2; i <= Math.ceil(n / POR_PAGINA); i++) sitemap.push([`${ruta}page/${i}/`, m]) }
    extra(RUTA_SECCION, publicados.length, nuevoMod(publicados))
    for (const c of CATEGORIAS) { const it = publicados.filter(a => a.categoria === c); extra(`${RUTA_SECCION}${c.slug}/`, it.length, nuevoMod(it)) }
  }
  // Google News: solo categorías de noticias y artículos de los últimos 2 días (requisito del formato).
  const limite = new Date(new Date(hoy + 'T12:00:00').getTime() - 2 * 86400000).toISOString().slice(0, 10)
  const noticias = publicados.filter(a => a.categoria.noticia && a.fecha >= limite).map(a => ({ path: a.ruta, titulo: a.titulo, fecha: a.fecha }))

  return { articulos: visibles, publicados, borradores, programados, avisos, pages, categorias: porCategoria, etiquetas: [...etiquetas.values()],
    feedXml: rss(publicados), sitemap, noticias }
}

function enlaceExterno(href) {
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(href)[1].toLowerCase()
  if (m === 'http' || m === 'https') return { href, externo: true }
  if (m === 'mailto') return { href, externo: false }
  throw Error(`enlace «${href}»: solo se admiten http, https y mailto`)
}

// ───────── RSS 2.0 ─────────
const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const rfc822 = iso => new Date(iso + 'T08:00:00Z').toUTCString()
export function rss(publicados) {
  const items = publicados.slice(0, MAX_FEED)
  const ultimo = items.reduce((m, a) => maxFecha(m, a.modificado), '1970-01-01')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n`
    + `<title>${xml(NOMBRE)} : guides et actualités</title>\n<link>${xml(urlAbsoluta(RUTA_SECCION))}</link>\n`
    + `<description>Guides d’achat, actualités des magasins et explications sur l’inflation.</description>\n<language>fr</language>\n`
    + `<lastBuildDate>${rfc822(ultimo)}</lastBuildDate>\n<atom:link href="${xml(urlAbsoluta(RUTA_SECCION + 'feed.xml'))}" rel="self" type="application/rss+xml"/>\n`
    + items.map(a => `<item>\n<title>${xml(a.titulo)}</title>\n<link>${xml(urlAbsoluta(a.ruta))}</link>\n<guid isPermaLink="true">${xml(urlAbsoluta(a.ruta))}</guid>\n`
      + `<pubDate>${rfc822(a.fecha)}</pubDate>\n<dc:creator>${xml(a.autor)}</dc:creator>\n<category>${xml(a.categoria.nombre)}</category>\n`
      + a.etiquetas.map(t => `<category>${xml(t.nombre)}</category>\n`).join('') + `<description>${xml(a.resumen)}</description>\n</item>\n`).join('')
    + `</channel>\n</rss>\n`
}
