# On achète quoi ? (onachetequoi.fr)

Comparador de precios de supermercados en Francia. Web estática generada con Node 24, sin dependencias. Tiene la misma estructura que el comparador polaco (cenakoszyka), pero **sin datos**: no hay cadenas, productos, logos ni artículos todavía. Todas las páginas se generan igual con el catálogo vacío.

## Arrancar y probar

- Vista previa local: `iniciar.cmd` (o `node server.mjs 4188`) y abre http://127.0.0.1:4188/.
- Pruebas: `node test-poradniki.mjs`, `node test-buscador.mjs` y `node test-pages.mjs` (esta última genera `dist/` con `build.mjs` y comprueba todos los enlaces).
- Publicación: `.github/workflows/pages.yml` ejecuta las pruebas, genera `dist/` y lo publica en GitHub Pages en cada push a `main`. `CNAME` apunta a `onachetequoi.fr`.

## Datos (lo que hay que rellenar)

| Archivo | Qué contiene |
| --- | --- |
| `katalog/katalog.json` | El catálogo: cadenas, categorías, productos con precios, marcas de distribuidor y productos básicos. Formato en `lector/LEEME.md`. |
| `katalog/off.json` | Ingredientes y valores nutricionales de Open Food Facts por EAN (opcional). |
| `zonas/zonas.json` | Departamentos, número de tiendas de cada cadena por departamento y prefijos de código postal. |
| `sections-data.mjs` | `CHAINS` (texto de cada cadena), `BASICS` (productos básicos con su página en `prix/`), `PROMO_PROPIA` (cadenas cuyas promociones se muestran). |
| `data.js` | `brandFiles`: nombre de la cadena → archivo de su logo en `brands/`. |
| `gazetki.mjs` | `GAZETKI`: cadena → URL de su página oficial de prospectus (comprobada a mano). |
| `site.mjs` | `TITULAIRE`: datos del responsable del sitio para las menciones legales. |
| `ilustraciones/mapa.json` | Qué ilustración usa cada producto o categoría. |
| `poradniki/articulos/` | Artículos de la sección Guides (ver `poradniki/LEEME.md`). |

Los textos legales (`site.mjs`: a-propos con mentions légales, confidentialité, conditions générales, cookies) están adaptados al derecho francés (RGPD, CNIL, LCEN, médiation de la consommation), pero conviene que los revise un abogado antes del lanzamiento.

## Rutas del sitio

| Ruta | Módulo | Contenido |
| --- | --- | --- |
| `/` | `portada.mjs`, `accueil.js` | Portada con buscador, «Où c’est moins cher aujourd’hui», promociones, categorías y marcas de distribuidor |
| `produits/…` | `katalog.mjs` | Catálogo: categorías, subcategorías y fichas de producto |
| `prix/…` | `sections.mjs` | Productos básicos por cadena; `prix/marques-distributeur/` |
| `enseignes/…` | `sections.mjs` | Página de cada cadena |
| `prospectus/…` | `gazetki.mjs` | Enlaces a los prospectus oficiales y promociones de la semana |
| `guides/…` | `poradniki*.mjs` | Artículos, categorías, temas (`theme/`), paginación (`page/N/`) y RSS (`guides/feed.xml`) |
| `recherche/` | `buscador.mjs`, `recherche.js` | Buscador en el navegador; índice en `recherche/index.txt` y fotos en `recherche/photos.txt` |
| `liste/` | `lista.mjs`, `liste.js` | Lista de la compra y comparación de la lista completa por cadena |
| `zone/` | `strefa.mjs` | Elección de departamento o código postal |
| `comment-ca-marche/`, `questions/`, `a-propos/`, `confidentialite/`, `conditions-generales/`, `cookies/` | `site.mjs` | Páginas informativas y legales |

`pages.mjs` reúne todas las páginas y les pone la cabecera, el menú y el pie comunes. Los nombres de archivos y variables internos siguen en polaco o español (por ejemplo `strefa.mjs`, `gazetki.mjs`); solo lo que ve el usuario está en francés.

Claves de `localStorage` (no hay cookies ni analítica): `liste-v1` (lista de la compra), `zone-v1` (departamento), `favoris-v1` (productos favoritos), `enseigne-preferee-v1` (cadena preferida).

## Lanzamiento SEO (qué cambiar el día del dominio)

Todo depende de una constante en `seo.mjs`:

- `LANZADO = false` (por defecto): noindex en todas las páginas, canonical absoluto a `https://onachetequoi.fr/`, `robots.txt` con `Allow: /` y **sin** línea Sitemap. Los sitemaps se generan igualmente en `dist/`.
- `LANZADO = true`: se quita el noindex (salvo `recherche/` y `liste/`, que quedan en noindex,follow, y `guides/theme/`) y `robots.txt` declara `Sitemap: https://onachetequoi.fr/sitemap.xml`.

Pasos: poner `LANZADO = true`, `node build.mjs`, publicar `dist/`, dar de alta `sitemap.xml` en Search Console y Bing Webmaster, y (opcional) crear la clave de IndexNow según `narzedzia/indexnow.mjs`. `DOMINIO_PROPIO` en `seo.mjs` está en `false` mientras la web se sirve en `alexgalindoeu.github.io/monpanierjuste/` (repo `alexgalindoeu/monpanierjuste`); ponlo en `true` cuando onachetequoi.fr apunte a GitHub Pages.

`build.mjs` genera además `sitemap.xml` (índice), `sitemaps/sections.xml`, `sitemaps/guides.xml`, `sitemaps/guides-news.xml`, `sitemaps/produits-N.xml` (máx. 45 000 URL cada uno), `404.html`, `llms.txt` y `manifest.webmanifest`.

## Diseño

Archivo para titulares, Public Sans para lectura e IBM Plex Mono para etiquetas (licencias en `fonts/`). Colores: verde #103e35, marfil #faf8ef y amarillo #ffca3b. Reglas de presentación en `PAUTAS.md`; iconos en `iconos/LEEME.md`; ilustraciones en `ilustraciones/LEEME.md`.
