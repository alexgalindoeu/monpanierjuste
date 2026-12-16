// Conversor Markdown → HTML propio y pequeño (sin dependencias) para la sección «Poradniki».
//
// Qué entiende: encabezados, párrafos, listas (con anidación), enlaces, imágenes, negrita, cursiva, tachado,
// código en línea y en bloque, citas, tablas simples, línea horizontal y «bloques de datos» {{...}} (los resuelve
// quien llama mediante opciones.bloque). TODO el texto del autor se escapa: el HTML en bruto NO existe en este
// Markdown (si escribes <b>, saldrá literalmente «<b>»). Los comentarios <!-- así --> se descartan.
//
// Es deliberadamente un subconjunto: no hay HTML en línea, notas al pie, listas de tareas ni enlaces por referencia.

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// «Œufs & Crème» → «oeufs-creme» (la œ no se descompone con NFD, por eso va aparte).
export const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// ───────── Frontmatter ─────────
// Subconjunto de YAML: «clave: valor», textos con o sin comillas, true/false, listas «[a, b]» o con «- elemento».
function valor(raw, n) {
  const v = raw.trim()
  if (v === '') return ''
  if (v === 'true') return true
  if (v === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(v)) return v // los números se dejan como texto (fechas, ids): quien valida decide
  if (v[0] === '[') {
    if (v.at(-1) !== ']') throw Error(`Frontmatter, línea ${n}: lista sin cerrar «]»`)
    const dentro = v.slice(1, -1).trim()
    if (!dentro) return []
    return [...dentro.matchAll(/\s*("(?:[^"\\]|\\.)*"|'[^']*'|[^,]+?)\s*(?:,|$)/g)].map(m => valor(m[1], n))
  }
  if (v[0] === '"') {
    if (v.length < 2 || v.at(-1) !== '"') throw Error(`Frontmatter, línea ${n}: comillas sin cerrar`)
    return v.slice(1, -1).replace(/\\(["\\])/g, '$1')
  }
  if (v[0] === "'") {
    if (v.length < 2 || v.at(-1) !== "'") throw Error(`Frontmatter, línea ${n}: comillas sin cerrar`)
    return v.slice(1, -1).replaceAll("''", "'")
  }
  return v
}

// Devuelve {datos, cuerpo, desplazamiento}. Sin bloque «---» al principio no hay datos (y es un error para un artículo).
export function parsearFrontmatter(texto) {
  const t = String(texto).replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')
  const m = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(t)
  if (!m) return { datos: null, cuerpo: t }
  const datos = {}
  const lineas = m[1].split('\n')
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i]
    if (!l.trim() || l.trim().startsWith('#')) continue
    const mm = /^([A-Za-z_][\w-]*)\s*:(.*)$/.exec(l)
    if (!mm) throw Error(`Frontmatter, línea ${i + 2}: se esperaba «clave: valor» y hay «${l.trim()}»`)
    const [, k, resto] = mm
    if (k in datos) throw Error(`Frontmatter, línea ${i + 2}: la clave «${k}» está repetida`)
    if (resto.trim() === '') { // ¿lista con guiones en las líneas siguientes?
      const items = []
      while (i + 1 < lineas.length && /^\s*-\s+/.test(lineas[i + 1])) items.push(valor(lineas[++i].replace(/^\s*-\s+/, ''), i + 2))
      datos[k] = items.length ? items : ''
    } else datos[k] = valor(resto, i + 2)
  }
  return { datos, cuerpo: t.slice(m[0].length) }
}

// ───────── Inline ─────────
function inline(texto, ctx) {
  const g = [] // fragmentos de HTML ya construidos (se protegen del resto de reglas con marcadores)
  const guarda = h => '\u0000' + (g.push(h) - 1) + '\u0000'
  let t = String(texto).replaceAll('\u0000', '')
  t = t.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, c) => guarda('<code>' + esc(c.trim()) + '</code>'))
  t = t.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (_, alt, src, titulo) => {
    const url = ctx.opciones.imagen ? ctx.opciones.imagen(src) : src
    return guarda(`<img src="${esc(url)}" alt="${esc(alt)}"${titulo ? ` title="${esc(titulo)}"` : ''} loading="lazy">`)
  })
  t = t.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (_, label, href, titulo) => {
    const r = ctx.opciones.enlace ? ctx.opciones.enlace(href) : enlaceBasico(href)
    const attrs = `href="${esc(r.href)}"${titulo ? ` title="${esc(titulo)}"` : ''}${r.externo ? ' rel="noopener nofollow" target="_blank"' : ''}`
    return guarda(`<a ${attrs}>`) + label + guarda('</a>')
  })
  t = t.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, u) => guarda(`<a href="${esc(u)}" rel="noopener nofollow" target="_blank">${esc(u)}</a>`))
  t = esc(t)
  t = t.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
    .replace(/(^|[^\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?=[^\s_])([^_]*?[^\s_])_(?!\w)/g, '$1<em>$2</em>')
    .replace(/(?: {2,}|\\)\n/g, '<br>\n')
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => g[+i])
}

// Política por defecto de enlaces: http(s), mailto, anclas y rutas relativas; nada de javascript:, data:, etc.
export function enlaceBasico(href) {
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(href)
  if (!m) return { href, externo: false }
  const esquema = m[1].toLowerCase()
  if (esquema === 'http' || esquema === 'https') return { href, externo: true }
  if (esquema === 'mailto') return { href, externo: false }
  throw Error(`Enlace no permitido: «${href}» (solo http, https, mailto, anclas y rutas del sitio)`)
}

// ───────── Bloques ─────────
const RE_ENCABEZADO = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/
const RE_VALLA = /^```(.*)$/
const RE_HR = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})[ \t]*$/
const RE_LISTA = /^(\s*)([-*+]|\d{1,9}[.)])[ \t]+(.*)$/
const RE_BLOQUE = /^\{\{\s*(.+?)\s*\}\}\s*$/
const RE_SEP_TABLA = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/
const RE_IMAGEN_SOLA = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)$/
const sangria = l => /^ */.exec(l)[0].length
const arranca = l => RE_ENCABEZADO.test(l) || RE_VALLA.test(l) || RE_HR.test(l) || RE_LISTA.test(l) || RE_BLOQUE.test(l) || /^ {0,3}>/.test(l)

function celdas(linea) {
  let t = linea.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1)
  return t.split(/(?<!\\)\|/).map(c => c.trim().replaceAll('\\|', '|'))
}

function tabla(lineas, i, ctx) {
  const cab = celdas(lineas[i])
  const alin = celdas(lineas[i + 1]).map(c => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : '')
  const attr = k => alin[k] ? ` style="text-align:${alin[k]}"` : ''
  let j = i + 2
  const filas = []
  while (j < lineas.length && lineas[j].trim() && lineas[j].includes('|')) filas.push(celdas(lineas[j++]))
  const html = `<div class="kt-wrap"><table class="kt"><thead><tr>${cab.map((c, k) => `<th scope="col"${attr(k)}>${inline(c, ctx)}</th>`).join('')}</tr></thead>`
    + `<tbody>${filas.map(f => `<tr>${cab.map((_, k) => `<td${attr(k)}>${inline(f[k] ?? '', ctx)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  return [html, j]
}

function lista(lineas, i, ctx) {
  const m0 = RE_LISTA.exec(lineas[i])
  const base = m0[1].length, ordenada = /\d/.test(m0[2])
  const inicio = ordenada ? parseInt(m0[2], 10) : 1
  const items = []
  while (i < lineas.length) {
    const m = RE_LISTA.exec(lineas[i])
    if (!m || m[1].length !== base || /\d/.test(m[2]) !== ordenada) break
    const quitar = base + m[2].length + 1
    const contenido = [m[3]]
    i++
    while (i < lineas.length) {
      const l = lineas[i]
      if (!l.trim()) { // línea en blanco: la lista sigue solo si lo siguiente está más sangrado
        let j = i
        while (j < lineas.length && !lineas[j].trim()) j++
        if (j < lineas.length && sangria(lineas[j]) > base) { contenido.push(''); i = j; continue }
        break
      }
      if (sangria(l) > base) { contenido.push(l.slice(Math.min(sangria(l), quitar))); i++; continue }
      if (RE_LISTA.test(l) || arranca(l)) break
      contenido.push(l.trim()); i++ // continuación perezosa del párrafo del elemento
    }
    let h = bloques(contenido, ctx)
    h = h.replace(/^<p>([\s\S]*?)<\/p>(?=\n?<ul|\n?<ol|$)/, '$1') // listas «compactas»: sin <p> en el primer párrafo
    items.push(`<li>${h}</li>`)
  }
  const tag = ordenada ? 'ol' : 'ul'
  return [`<${tag}${ordenada && inicio !== 1 ? ` start="${inicio}"` : ''}>${items.join('')}</${tag}>`, i]
}

function idUnico(texto, ctx) {
  const base = slugify(texto.replace(/<[^>]+>/g, '')) || 'sekcja'
  let id = base, n = 2
  while (ctx.ids.has(id)) id = base + '-' + n++
  ctx.ids.add(id)
  return id
}

function bloques(lineas, ctx) {
  const out = []
  let i = 0
  while (i < lineas.length) {
    const l = lineas[i]
    if (!l.trim()) { i++; continue }
    let m
    if ((m = RE_VALLA.exec(l))) { // bloque de código
      const cod = []
      i++
      while (i < lineas.length && !/^```\s*$/.test(lineas[i])) cod.push(lineas[i++])
      i++
      out.push(`<pre><code>${esc(cod.join('\n'))}</code></pre>`)
      continue
    }
    if ((m = RE_ENCABEZADO.exec(l))) {
      const nivel = Math.max(2, m[1].length) // el h1 es el título del artículo: «#» y «##» dan h2
      const html = inline(m[2], ctx)
      const id = idUnico(html, ctx)
      ctx.titulos.push({ nivel, id, texto: html.replace(/<[^>]+>/g, '') })
      out.push(`<h${nivel} id="${id}">${html}</h${nivel}>`)
      i++
      continue
    }
    if (RE_HR.test(l)) { out.push('<hr>'); i++; continue }
    if ((m = RE_BLOQUE.exec(l))) {
      if (!ctx.opciones.bloque) throw Error(`Bloque de datos «${m[1]}» sin resolutor`)
      out.push(ctx.opciones.bloque(m[1]))
      i++
      continue
    }
    if (/^ {0,3}>/.test(l)) {
      const q = []
      while (i < lineas.length && /^ {0,3}>/.test(lineas[i])) q.push(lineas[i++].replace(/^ {0,3}> ?/, ''))
      out.push(`<blockquote>${bloques(q, ctx)}</blockquote>`)
      continue
    }
    if (l.includes('|') && i + 1 < lineas.length && RE_SEP_TABLA.test(lineas[i + 1]) && lineas[i + 1].includes('-') && celdas(l).length === celdas(lineas[i + 1]).length) {
      const [h, j] = tabla(lineas, i, ctx)
      out.push(h); i = j
      continue
    }
    if (RE_LISTA.test(l)) {
      const [h, j] = lista(lineas, i, ctx)
      out.push(h); i = j
      continue
    }
    // Párrafo: hasta una línea en blanco o el comienzo de otro bloque.
    const p = [l]
    i++
    while (i < lineas.length && lineas[i].trim() && !arranca(lineas[i]) && !(lineas[i].includes('|') && i + 1 < lineas.length && RE_SEP_TABLA.test(lineas[i + 1]))) p.push(lineas[i++])
    const texto = p.map(x => x.trim() === x ? x : x.replace(/^\s+/, '')).join('\n')
    const im = RE_IMAGEN_SOLA.exec(texto.trim())
    if (im) { // imagen sola en su párrafo → <figure> con pie opcional (el texto entre comillas)
      const url = ctx.opciones.imagen ? ctx.opciones.imagen(im[2]) : im[2]
      out.push(`<figure><img src="${esc(url)}" alt="${esc(im[1])}" loading="lazy">${im[3] ? `<figcaption>${esc(im[3])}</figcaption>` : ''}</figure>`)
    } else out.push(`<p>${inline(texto, ctx)}</p>`)
  }
  return out.join('\n')
}

// markdownAHtml(texto, opciones) → { html, titulos:[{nivel,id,texto}], palabras }
//   opciones.bloque(contenido)  → HTML de un «{{ contenido }}» (si falta, un bloque de datos es un error)
//   opciones.imagen(src)        → URL final de una imagen (lanza si no es válida)
//   opciones.enlace(href)       → {href, externo} (por defecto enlaceBasico)
export function markdownAHtml(texto, opciones = {}) {
  const limpio = String(texto).replace(/^\uFEFF/, '').replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '')
  const ctx = { opciones, titulos: [], ids: new Set() }
  const html = bloques(limpio.split('\n'), ctx)
  const texto2 = html.replace(/<(table|pre)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  return { html, titulos: ctx.titulos, palabras: (texto2.match(/[^\s]+/g) || []).length }
}
