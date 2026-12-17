// SEO: configuración única y ayudantes del <head> (canonical, Open Graph, robots).
//
// INTERRUPTOR DE LANZAMIENTO. El día que onachetequoi.fr esté conectado, basta con:
//   1. poner LANZADO = true (aquí abajo);
//   2. ejecutar node build.mjs y publicar dist/;
//   3. dar de alta https://onachetequoi.fr/sitemap.xml en Search Console y Bing Webmaster;
//   4. opcional: IndexNow (ver narzedzia/indexnow.mjs).
// Con LANZADO = false (seguro por defecto) todas las páginas llevan noindex, robots.txt no
// anuncia ningún sitemap y no se bloquea el rastreo (Allow: /), así que la vista previa en
// GitHub Pages sigue funcionando. Con LANZADO = true se quita el noindex, salvo en recherche/ y
// liste/ (noindex,follow), y robots.txt declara el sitemap.
export const BASE_URL = 'https://onachetequoi.fr/'
export const LANZADO = false

// Imagen para og:image (cuadrada, 512 px: coincide con twitter:card=summary). Ruta relativa a la raíz.
export const IMAGEN_OG = 'iconos/icono-512.png'
export const COLOR_TEMA = '#103e35'
export const NOMBRE = 'On achète quoi ?'

// Rutas que nunca se indexan aunque el sitio esté lanzado (resultados dinámicos / contenido personal).
// Las páginas de tema de guides/theme/ son listados repetidos de artículos: tampoco se indexan.
const SIEMPRE_NOINDEX = ['recherche/', 'liste/']
export const esNoindexSiempre = path => SIEMPRE_NOINDEX.includes(path) || path.startsWith('guides/theme/')

// ¿Se sirve ya en el dominio propio (onachetequoi.fr, en la raíz «/»)? Va aparte de LANZADO:
// el dominio y la indexación son decisiones distintas. Mientras sea false, la vista previa vive en /monpanierjuste/ (alexgalindoeu.github.io/monpanierjuste/).
export const DOMINIO_PROPIO = false
// Prefijo de ruta en el que se sirve el sitio ahora mismo (solo lo usa la 404, que necesita rutas absolutas).
export const RAIZ_SERVIDA = DOMINIO_PROPIO ? '/' : '/monpanierjuste/'

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// Valor de <meta name="robots"> o null si la página es indexable.
export function robotsMeta(path, { forzarNoindex = false } = {}) {
  if (forzarNoindex || !LANZADO) return 'noindex'
  return esNoindexSiempre(path) ? 'noindex,follow' : null
}

export const urlAbsoluta = path => BASE_URL + encodeURI(path || '')

// Etiquetas SEO del <head>. `path` es la ruta con barra final ('' = portada); null si no tiene URL propia (404).
// ogType: 'website' (por defecto) o 'article'; image: URL absoluta de la imagen para compartir (por defecto IMAGEN_OG, cuadrada).
export function metaHead({ path, title, description, home, noindex = false, ogType = 'website', image = null }) {
  const robots = robotsMeta(path, { forzarNoindex: noindex })
  const url = path == null ? null : urlAbsoluta(path)
  return [
    robots ? `<meta name="robots" content="${robots}">` : '',
    url ? `<link rel="canonical" href="${esc(url)}">` : '',
    `<meta name="theme-color" content="${COLOR_TEMA}">`,
    `<meta property="og:site_name" content="${esc(NOMBRE)}">`,
    `<meta property="og:locale" content="fr_FR">`,
    `<meta property="og:type" content="${ogType}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    url ? `<meta property="og:url" content="${esc(url)}">` : '',
    image ? `<meta property="og:image" content="${esc(image)}">` : `<meta property="og:image" content="${esc(BASE_URL + IMAGEN_OG)}"><meta property="og:image:width" content="512"><meta property="og:image:height" content="512">`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(image || BASE_URL + IMAGEN_OG)}">`,
    `<link rel="manifest" href="${home}manifest.webmanifest">`
  ].filter(Boolean).join('')
}

// ---- Ficheros de rastreo (los escribe build.mjs en dist/) ----

export function robotsTxt() {
  if (!LANZADO) return 'User-agent: *\nAllow: /\n'
  // Se permiten expresamente los buscadores y asistentes de IA. Los dos .txt del buscador son datos, no páginas.
  const bots = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'Google-Extended', 'PerplexityBot',
    'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'Applebot-Extended', 'DuckAssistBot']
  return `Sitemap: ${BASE_URL}sitemap.xml\n\n# Buscadores y asistentes de IA son bienvenidos.\n# Resumen para modelos de lenguaje: ${BASE_URL}llms.txt\n\n`
    + bots.map(b => `User-agent: ${b}\nAllow: /\n`).join('\n')
    + `\nUser-agent: *\nAllow: /\nDisallow: /recherche/index.txt\nDisallow: /recherche/photos.txt\n`
}

export function manifest() {
  // Rutas relativas: valen tanto en la vista previa (subcarpeta) como en el dominio final.
  return JSON.stringify({
    name: 'On achète quoi ? Comparateur de prix des supermarchés', short_name: 'On achète quoi', lang: 'fr', dir: 'ltr',
    start_url: './', scope: './', display: 'standalone', background_color: '#fcfcf8', theme_color: COLOR_TEMA,
    categories: ['shopping', 'utilities'],
    icons: [
      { src: 'iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }
    ]
  }, null, 2) + '\n'
}

const MOIS = { janvier: 1, février: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, août: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12 }
// «Dernière mise à jour : 14 décembre 2026» → 2026-12-14 (o null si el HTML no la trae).
export function fechaActualizacion(html) {
  const m = /Dernière mise à jour : (\d{1,2})(?:er)? ([a-zéû]+) (\d{4})/.exec(html)
  if (!m || !MOIS[m[2]]) return null
  return `${m[3]}-${String(MOIS[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export const sitemapUrls = (entradas) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + entradas.map(([path, lastmod]) => `<url><loc>${xml(urlAbsoluta(path))}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n'
export const sitemapIndex = (ficheros, lastmod) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + ficheros.map(f => `<sitemap><loc>${xml(BASE_URL + f)}</loc><lastmod>${lastmod}</lastmod></sitemap>`).join('\n') + '\n</sitemapindex>\n'

// Sitemap de Google News (opcional): [{path, titulo, fecha}] de noticias de los últimos 2 días.
export const sitemapNoticias = (entradas) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n`
  + entradas.map(e => `<url><loc>${xml(urlAbsoluta(e.path))}</loc><news:news><news:publication><news:name>${xml(NOMBRE)}</news:name><news:language>fr</news:language></news:publication>`
    + `<news:publication_date>${e.fecha}</news:publication_date><news:title>${xml(e.titulo)}</news:title></news:news></url>`).join('\n') + '\n</urlset>\n'

export const MAX_URLS_SITEMAP = 45000

export function llmsTxt({ fecha, nSieci, nProductos }) {
  return `# ${NOMBRE}

> On achète quoi ? (${BASE_URL}) est un comparateur gratuit des prix en supermarché en France : trouvez un produit et voyez dans quelle enseigne il coûte le moins cher. / Free price comparison of supermarket products in France.

Données au ${fecha}. Le catalogue compte ${nProductos.toLocaleString('fr-FR')} produits dans ${nSieci} enseignes. Les prix sont mis à jour une fois par semaine ; ils sont indicatifs et peuvent varier selon le magasin et la ville. / Prices are refreshed weekly and are indicative only.

## Rubriques principales / Main sections

- [Catalogue des produits](${BASE_URL}produits/) : catégories, sous-catégories et fiches produits avec le prix dans chaque enseigne et le prix au kilo ou au litre.
- [Prix des produits de base](${BASE_URL}prix/) : comparaison du prix d’un panier de produits de base selon l’enseigne.
- [Enseignes](${BASE_URL}enseignes/) : les enseignes comparées, leurs promotions et leurs baisses de prix.
- [Guides et actualités](${BASE_URL}guides/) : conseils d’achat, classements « où est-ce moins cher », explications sur l’inflation et la réduflation ; flux RSS : ${BASE_URL}guides/feed.xml.
- [Prospectus](${BASE_URL}prospectus/) : liens vers les prospectus officiels des enseignes et promotions de la semaine du catalogue.
- [Recherche](${BASE_URL}recherche/) : recherche de produits par nom, marque ou format.
- [Comment ça marche](${BASE_URL}comment-ca-marche/) : d’où viennent les prix et comment nous les comparons.
- [Questions fréquentes](${BASE_URL}questions/)
`
}
