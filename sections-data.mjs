// Datos editoriales de las secciones «Enseignes» y «Prix» (web francesa).
// Vacíos: se rellenan cuando haya cadenas y productos básicos franceses con precios.

// Enseignes: tipo de tienda y una descripción neutra, sin cifras que no podamos verificar.
// La fuente de los precios no va aquí: sale de katalog/katalog.json (cadenas[].fuente).
// Ejemplo: Lidl: { kind: 'Enseigne de hard-discount', about: 'Magasins à l’assortiment court, surtout en marques propres.' }
export const CHAINS = {}

// «chez Lidl», «chez Carrefour»: en francés la preposición no cambia con el nombre de la enseigne.
export const lokal = n => 'chez ' + n

// Produits de base para la sección «Prix»: slug, nombre, complemento tras «Prix» («du lait demi-écrémé»),
// categoría (índice de CATS en sections.mjs) y consejo.
// Ejemplo: ['lait-demi-ecreme', 'Lait demi-écrémé UHT', 'du lait demi-écrémé', 1, 'Comparez le prix au litre : …']
export const BASICS = [].map(([slug, name, gen, cat, tip]) => ({ slug, name, gen, cat, tip }))

// Cadenas cuyas promociones vienen de su propia web o catálogo (no de plataformas de reparto).
// Las rebajas de una plataforma de reparto no son de la cadena: nunca se muestran como promoción de la cadena.
export const PROMO_PROPIA = new Set([])
