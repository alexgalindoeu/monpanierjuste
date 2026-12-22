// Buscador de productos (recherche/): índice en recherche/index.txt, todo en el navegador.
// Las funciones puras (norm, tokeny, rutas, ranking) van aparte para que test-buscador.mjs las pruebe en Node.
(function (global) {
  'use strict'
  // Minúsculas, sin acentos, œ→oe: «Crème brûlée» y «creme brulee» son la misma palabra.
  const norm = s => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const JEDN = { l: 1, ml: 1, g: 1, kg: 1, cl: 1 }
  // «2 l» da también «2l»: así escribe la gente la capacidad.
  const tokeny = s => {
    const t = norm(s).split(/[^a-z0-9]+/).filter(Boolean)
    for (let k = 0; k + 1 < t.length; k++) if (/^[0-9]+$/.test(t[k]) && JEDN[t[k + 1]] === 1) t.push(t[k] + t[k + 1])
    return t
  }
  const slugify = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const zl = g => (g / 100).toFixed(2).replace('.', ',') + '\u00a0€'
  // En francés, 0 y 1 van en singular.
  const liczba = (n, a, b) => n <= 1 ? a : b

  // Motor: con las columnas del índice construye los textos de búsqueda (una vez, unos 30 ms para 28 000 productos).
  function silnik(d) {
    const N = d.n.length
    const H = new Array(N), S = new Array(N), maska = new Array(N), min = new Uint32Array(N), ile = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      const nt = tokeny(d.n[i])
      S[i] = nt.join(' ')
      H[i] = ' ' + (d.t[i] ? nt.concat(tokeny(d.t[i])) : nt).join(' ') + ' '
      let m = 0n, lo = 1e9
      for (const e of d.p[i]) { m |= 1n << BigInt(e & 255); lo = Math.min(lo, e >> 8) }
      maska[i] = m; min[i] = lo
      let c = 0; for (let x = m; x; x &= x - 1n) c++
      ile[i] = c
    }
    const cena = (i, filtr) => {
      filtr = BigInt(filtr || 0)
      if (!filtr) return min[i]
      let lo = 1e9
      for (const e of d.p[i]) if (filtr & (1n << BigInt(e & 255))) lo = Math.min(lo, e >> 8)
      return lo
    }
    function dopasuj(slowa, filtr) {
      const frazy = slowa.map(w => ' ' + w), wyn = []
      const fraza = slowa.join(' ')
      for (let i = 0; i < N; i++) {
        if (!maska[i] || (filtr && !(maska[i] & filtr))) continue
        const h = H[i]
        let ok = true, dokladne = 0
        for (let k = 0; k < frazy.length; k++) {
          if (h.indexOf(frazy[k]) < 0) { ok = false; break }
          // palabra completa (no solo prefijo)
          if (h.indexOf(frazy[k] + ' ') >= 0) dokladne++
        }
        if (!ok) continue
        let sc = ile[i] * 12 + dokladne * 40 - S[i].length * 0.3
        const sn = S[i] + ' '
        if (sn.startsWith(fraza + ' ')) sc += 1000
        else if (sn.startsWith(fraza)) sc += 600
        else if (sn.startsWith(slowa[0])) sc += 300
        wyn.push(i, sc)
      }
      return wyn
    }
    // Devuelve los índices de producto del mejor al peor. Si nada coincide, recorta el final de las palabras largas (plurales: «tomates» → «tomate»).
    function szukaj(q, filtr = 0) {
      filtr = BigInt(filtr)
      const slowa = tokeny(q)
      if (!slowa.length) return []
      let w = dopasuj(slowa, filtr)
      if (!w.length) {
        const kr = slowa.map(s => s.length >= 7 ? s.slice(0, -2) : s.length >= 5 ? s.slice(0, -1) : s)
        if (kr.some((s, k) => s !== slowa[k])) w = dopasuj(kr, filtr)
      }
      const idx = [], sc = []
      for (let k = 0; k < w.length; k += 2) { idx.push(w[k]); sc.push(w[k + 1]) }
      const ord = idx.map((_, k) => k).sort((a, b) => sc[b] - sc[a] || a - b)
      return ord.map(k => idx[k])
    }
    return { szukaj, cena, maska, ile, N }
  }

  // Ruta de la ficha: produits/<cat>/<subcat>/<slug del nombre>-<sufijo>/ (sufijo del índice).
  // El último segmento de la ruta es también el id del producto en la lista de la compra (liste.js).
  function segment(d, i) {
    const r = d.r[i]
    return r[0] === '=' ? r.slice(1) : slugify(d.n[i]).slice(0, 60).replace(/-$/, '') + '-' + r
  }
  function sciezka(d, i) {
    const k = d.kk[i], kat = d.k[k >> 5]
    return 'produits/' + kat[0] + '/' + kat[1][k & 31] + '/' + segment(d, i) + '/'
  }

  function rozmiar(t) {
    const m = /^(?:env\.\s*)?(?:(\d+)\s*[×x]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|pièces?|pcs?\.?)(?![a-ząćęłńóśźż])/i.exec(String(t || '').trim())
    if (!m) return null
    const q = (m[1] ? +m[1] : 1) * parseFloat(m[2].replace(',', '.')), u = m[3].toLowerCase()
    if (!(q > 0)) return null
    return u === 'kg' ? { u: 'kg', q } : u === 'g' ? { u: 'kg', q: q / 1000 } : u === 'l' ? { u: 'l', q } : u === 'ml' ? { u: 'l', q: q / 1000 } : u === 'cl' ? { u: 'l', q: q / 100 } : { u: 'pièce', q }
  }

  // Silnik: sur kolumn indeksu buduje teksty do przeszukania (jednorazowo, ok. 30 ms dla 28 tys. produits).
  const API = { norm, tokeny, slugify, silnik, sciezka, segment, zl, liczba, rozmiar }
  if (typeof module !== 'undefined') module.exports = API
  if (typeof document === 'undefined') return
  global.Szukaj = API

  // ───────── Interfejs ─────────
  const kor = document.getElementById('szk')
  if (!kor) return
  const $ = id => document.getElementById(id)
  const wej = $('szk-q'), form = $('szk-form'), sug = $('szk-sug'), lista = $('szk-list'), status = $('szk-status'), wiecej = $('szk-more')
  const pillsEl = [...kor.querySelectorAll('.szk-pill')]
  const KROK = 40
  let d = null, eng = null, foto = null, ladowanie = null, filtr = 0n, aktualne = [], pokazane = 0, tSug = 0, aktywna = -1, sugIdx = []
  // Ordenar y filtrar (se guardan en la URL): wyklucz = máscara de cadenas excluidas.
  let sortuj = '', porown = false, cmin = null, cmax = null, wyklucz = 0n
  const skrypt = document.currentScript

  // Un mismo código de barras puede tener observaciones de distintos departamentos.
  let zone = null, tous = null
  try { zone = JSON.parse(localStorage.getItem('zone-v1')) } catch {}
  const source = document.createElement('select')
  source.setAttribute('aria-label','Source des prix')
  source.add(new Option('Tous les prix',''))
  source.add(new Option('Sites officiels uniquement','web'))
  const ligne = document.createElement('label')
  ligne.className = 'kt-f'
  ligne.append('Source des prix ',source)
  // Todos los precios vienen hoy de las webs: el selector de fuente solo vuelve si hay precios tomados en tienda.
  if (source.options.length > 2) form.after(ligne)
  source.onchange = async () => {
    try { await wczytaj() } catch { source.value = ''; return }
    d.p = tous.map((row,i)=>{
      if(source.value==='web')return d.direct[i]?row:[]
      if(source.value==='releves')return d.direct[i]?[...new Map(d.local[i].map(([,offre])=>[offre&255,offre])).values()].sort((a,b)=>a-b):row
      if(source.value!=='zone')return row
      const prix = new Map()
      for (const [dep,offre] of d.local[i]) if (dep === zone.s && !prix.has(offre & 255)) prix.set(offre & 255, offre)
      return [...prix.values()].sort((a,b)=>a-b)
    })
    eng = silnik(d)
    uruchom(wej.value, false)
  }
  function wczytaj() {
    if (ladowanie) return ladowanie
    ladowanie = fetch(kor.dataset.indeks).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).then(j => {
      d = j; tous = j.p; eng = silnik(j); return j
    })
    ladowanie.catch(() => { ladowanie = null })
    return ladowanie
  }
  function wczytajFoto() {
    if (foto || !d) return
    foto = []
    fetch(kor.dataset.fotos).then(r => r.json()).then(f => {
      foto = f
      for (const im of lista.querySelectorAll('img[data-i]')) { const u = fotoUrl(+im.dataset.i); if (u && im.classList.contains('szk-ico')) { im.src = u; im.classList.remove('szk-ico') } }
    }).catch(() => { foto = null })
  }
  const fotoUrl = i => foto && foto[i] ? d.u + foto[i] : ''
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const home = kor.dataset.home
  // Productos sin foto: el icono de su categoría, como en el resto de la web (no un recuadro vacío).
  const IKONY = (() => { try { return JSON.parse(kor.dataset.ikony || '{}') } catch { return {} } })()
  const ikonaUrl = i => home + 'iconos/' + (IKONY[d.k[d.kk[i] >> 5][0]] || 'koszyk') + '.svg'
  // Foto que no carga (enlace roto en la web de la cadena): también el icono de su categoría.
  kor.addEventListener('error', e => { const im = e.target; if (im.tagName === 'IMG' && im.dataset.i && !im.classList.contains('szk-ico')) { im.src = ikonaUrl(+im.dataset.i); im.classList.add('szk-ico') } }, true)
  const logo = c => !d.l[c] ? `<small>${esc(d.c[c])}</small>` : `<img src="${home}brands/${d.l[c]}" alt="" title="${esc(d.c[c])}" width="20" height="20">`
  const lancuchy = i => d.p[i].map(e => e & 255).filter(c => !(wyklucz & (1n << BigInt(c))))

  // Máscara efectiva de cadenas (0 = todas): las del filtro «solo en…» menos las excluidas.
  const WSZ = (1n << BigInt(pillsEl.length)) - 1n
  const maskaEf = () => (filtr || wyklucz) ? ((filtr || WSZ) & ~wyklucz) : 0
  const bezSieci = () => (filtr || wyklucz) && !maskaEf()
  function cenaOd(i) { return eng.cena(i, maskaEf()) }

  // Placeholder corto: el largo se cortaba a 360 px.
  wej.placeholder = 'Ex. lait, café, beurre'

  // Esqueleto mientras se descarga el índice: filas vacías con la forma de un resultado (se sustituyen al llegar los datos).
  const SZKIELET = '<li class="szk-sk" aria-hidden="true"><span class="szk-sk-f"></span><span class="szk-sk-t"><i></i><i></i></span></li>'.repeat(6)
  const pokazSzkielet = () => { lista.innerHTML = SZKIELET; wiecej.hidden = true; lista.setAttribute('aria-busy', 'true') }
  const ukryjSzkielet = () => { lista.removeAttribute('aria-busy'); if (lista.querySelector('.szk-sk')) lista.innerHTML = '' }

  // Búsquedas recientes: sessionStorage (duran solo mientras la pestaña está abierta), como mucho 5.
  const OST = 'szk-ostatnie', MAXOST = 5
  const czytajOst = () => { try { const a = JSON.parse(sessionStorage.getItem(OST) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, MAXOST) : [] } catch { return [] } }
  const zapiszOst = a => { try { sessionStorage.setItem(OST, JSON.stringify(a.slice(0, MAXOST))) } catch {} }
  function zapamietaj(q) {
    q = q.trim()
    if (!tokeny(q).length) return
    zapiszOst([q, ...czytajOst().filter(x => norm(x) !== norm(q))])
  }
  const ostBox = document.createElement('div')
  ostBox.className = 'szk-ost'; ostBox.hidden = true
  form.appendChild(ostBox)
  function pokazOst() {
    const a = czytajOst()
    if (wej.value.trim() || !a.length) { ostBox.hidden = true; return }
    ostBox.innerHTML = '<div class="szk-ost-h"><span>Recherches récentes</span><button type="button" class="szk-ost-x" data-wyczysc>Effacer</button></div><ul>' +
      a.map(x => `<li><button type="button" data-ost="${esc(x)}">${esc(x)}</button></li>`).join('') + '</ul>'
    ostBox.hidden = false
  }
  const ukryjOst = () => { ostBox.hidden = true }
  ostBox.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault() })
  ostBox.addEventListener('click', e => {
    if (e.target.closest('[data-wyczysc]')) { zapiszOst([]); ukryjOst(); wej.focus(); return }
    const b = e.target.closest('[data-ost]')
    if (b) { wej.value = b.dataset.ost; ukryjOst(); uruchom(wej.value, true) }
  })

  function rzad(i) {
    const ch = [...new Set(lancuchy(i))], u = fotoUrl(i)
    const nazwy = ch.map(c => d.c[c]).join(', ')
    const idp = segment(d, i), nazwaLista = d.n[i] + (d.t[i] ? ' ' + d.t[i] : '')
    return `<li class="szk-item"><a href="${home}${sciezka(d, i)}"><span class="szk-ph">${u ? `<img src="${esc(u)}" data-i="${i}" alt="" width="48" height="48" loading="lazy">` : `<img data-i="${i}" alt="" width="48" height="48" loading="lazy">`}</span>` +
      `<span class="szk-nm"><strong title="${esc(nazwaLista)}">${esc(d.n[i])}</strong>${d.t[i] ? `<small>${esc(d.t[i])}</small>` : ''}<small>${['','Site officiel','Plusieurs enseignes'][d.direct[i]||0]}</small></span>` +
      `<span class="szk-pr"><b>dès ${zl(cenaOd(i))}</b><span class="szk-lg" aria-hidden="true">${ch.map(logo).join('')}</span><span class="szk-sr">Enseignes : ${esc(nazwy)}</span></span></a>` +
      `<span class="kt-q" data-id="${esc(idp)}" data-n="${esc(nazwaLista)}"><button type="button" class="lst-add kt-add" data-dodaj data-id="${esc(idp)}" data-n="${esc(nazwaLista)}" aria-pressed="false" aria-label="Ajouter à la liste : ${esc(nazwaLista)}">Liste</button></span></li>`
  }

  function pokaz(n) {
    const od = pokazane
    pokazane = Math.min(aktualne.length, od + n)
    if (!od) lista.innerHTML = ''
    lista.insertAdjacentHTML('beforeend', aktualne.slice(od, pokazane).map(rzad).join(''))
    if (global.Katalog) global.Katalog.sync(lista)
    for (const im of lista.querySelectorAll('img:not([src])')) im.removeAttribute('loading'), im.src = ikonaUrl(+im.dataset.i), im.classList.add('szk-ico')
    wiecej.hidden = pokazane >= aktualne.length
    wiecej.textContent = 'Afficher plus (' + (aktualne.length - pokazane).toLocaleString('fr-FR') + ')'
  }

  const sklepId = b => ((b.querySelector('img')?.getAttribute('src') || b.textContent.trim()).split('/').pop() || '').split('.')[0]
  function url(q) {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    const s = pillsEl.filter(b => filtr & (1n << BigInt(b.dataset.c))).map(sklepId)
    if (s.length) p.set('sklep', s.join(','))
    if (sortuj) p.set('sort', sortuj)
    if (porown) p.set('porown', '1')
    if (cmin != null) p.set('min', filtryEl.min.value)
    if (cmax != null) p.set('max', filtryEl.max.value)
    const bez = [...filtryEl.querySelectorAll('input[name=bez]:checked')].map(b => b.value)
    if (bez.length) p.set('bez', bez.join(','))
    return location.pathname + (p.toString() ? '?' + p : '')
  }

  // ── ordenar y filtrar ──
  const zlNum = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x >= 0 ? x : null }
  const filtryAktywne = () => !!(porown || cmin != null || cmax != null || wyklucz)
  // Precio por kg, l o unidad: del tamaño del producto (o de uno que aparezca en el nombre). null si no se puede calcular.
  function jednostkowa(i, cena) {
    let r = rozmiar(d.t[i])
    if (!r) { const m = /(\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l)(?![a-ząćęłńóśźż]))/i.exec(d.n[i]); r = m && rozmiar(m[1]) }
    return r ? { u: r.u, v: cena / r.q } : null
  }
  const RANGA = { kg: 0, l: 1, pièce: 2 }
  // Aplica «solo comparables», rango de precio y orden sobre los índices ya ordenados por relevancia (el empate conserva esa relevancia).
  function zastosuj(idx) {
    if (!sortuj && !filtryAktywne()) return idx
    const mk = maskaEf(), out = []
    for (const i of idx) {
      let lo = 1e9, hi = 0, n = 0
      for (const e of d.p[i]) if (!mk || mk & (1n << BigInt(e & 255))) { const v = e >> 8; n++; if (v < lo) lo = v; if (v > hi) hi = v }
      if (!n || (porown && n < 2)) continue
      if (cmin != null && lo < Math.round(cmin * 100)) continue
      if (cmax != null && lo > Math.round(cmax * 100)) continue
      out.push({ i, o: out.length, zl: n > 1 ? hi - lo : 0, pct: n > 1 && hi ? (hi - lo) / hi : 0, j: sortuj === 'jedn' ? jednostkowa(i, lo) : null })
    }
    if (sortuj === 'zl') out.sort((a, b) => b.zl - a.zl || a.o - b.o)
    else if (sortuj === 'pct') out.sort((a, b) => b.pct - a.pct || a.o - b.o)
    else if (sortuj === 'jedn') out.sort((a, b) => (!a.j - !b.j) || (a.j && (RANGA[a.j.u] - RANGA[b.j.u] || a.j.v - b.j.v)) || a.o - b.o)
    return out.map(x => x.i)
  }
  const filtryEl = document.createElement('form')
  filtryEl.className = 'kt-filtry szk-filtry'; filtryEl.hidden = true
  filtryEl.setAttribute('aria-label', 'Tri et filtres')
  filtryEl.innerHTML = '<label class="kt-f"><span>Trier par</span><select name="sort"><option value="">Pertinence</option><option value="zl">Économie (€)</option><option value="pct">Économie (%)</option><option value="jedn">Prix unitaire</option></select></label>' +
    '<label class="kt-f kt-f-chk"><input type="checkbox" name="porown"><span>Produits comparables uniquement</span></label>' +
    '<fieldset class="kt-f kt-f-cena"><legend>Prix (€)</legend><input type="number" name="min" inputmode="decimal" min="0" step="0.01" placeholder="min" aria-label="Prix minimum (€)"><span aria-hidden="true">–</span><input type="number" name="max" inputmode="decimal" min="0" step="0.01" placeholder="max" aria-label="Prix maximum (€)"></fieldset>' +
    '<details class="kt-f kt-f-bez"><summary>Exclure des enseignes</summary><div class="kt-bez">' +
    pillsEl.map(b => '<label><input type="checkbox" name="bez" value="' + esc(sklepId(b)) + '" data-c="' + b.dataset.c + '"><span>' + (b.querySelector('img') ? '<img src="' + esc(b.querySelector('img').getAttribute('src')) + '" alt="" width="18" height="18">' : '') + esc(b.textContent.trim()) + '</span></label>').join('') + '</div></details>' +
    '<button type="button" class="kt-f-reset" data-reset hidden>Réinitialiser les filtres</button>'
  if (pillsEl.length) pillsEl[0].parentNode.after(filtryEl)
  function odczytajFiltry() {
    sortuj = filtryEl.sort.value; porown = filtryEl.porown.checked
    cmin = zlNum(filtryEl.min.value); cmax = zlNum(filtryEl.max.value)
    wyklucz = 0n; let n = 0
    for (const b of filtryEl.querySelectorAll('input[name=bez]')) if (b.checked) { wyklucz |= 1n << BigInt(b.dataset.c); n++ }
    filtryEl.querySelector('[data-reset]').hidden = !(sortuj || filtryAktywne())
    filtryEl.querySelector('summary').textContent = n ? 'Exclure des enseignes (' + n + ')' : 'Exclure des enseignes'
  }
  function zmianaFiltrow() {
    odczytajFiltry()
    const q = wej.value.trim()
    history.replaceState(null, '', url(q))
    if (tokeny(q).length) uruchom(q, false)
  }
  let tFiltry = 0
  filtryEl.addEventListener('change', zmianaFiltrow)
  filtryEl.addEventListener('input', e => { if (e.target.type === 'number') { clearTimeout(tFiltry); tFiltry = setTimeout(zmianaFiltrow, 250) } })
  filtryEl.addEventListener('submit', e => e.preventDefault())
  filtryEl.querySelector('[data-reset]').addEventListener('click', () => { filtryEl.reset(); zmianaFiltrow(); filtryEl.sort.focus() })

  // ── posición de scroll al volver atrás (sessionStorage): se guardan el scroll y cuántos resultados se habían mostrado ──
  const KLUCZ_Y = 'szk-y:' + location.pathname + location.search
  let przywroc = null
  try {
    const tr = performance.getEntriesByType('navigation')[0].type
    if (tr === 'back_forward' || tr === 'reload') przywroc = JSON.parse(sessionStorage.getItem(KLUCZ_Y) || 'null')
  } catch {}
  history.scrollRestoration = 'manual'
  const zapiszPrzewiniecie = () => { try { sessionStorage.setItem('szk-y:' + location.pathname + location.search, JSON.stringify({ y: Math.round(scrollY), n: pokazane })) } catch {} }
  addEventListener('pagehide', zapiszPrzewiniecie)
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href]')) zapiszPrzewiniecie() }, true)
  function przywrocPrzewiniecie() {
    if (!przywroc) return
    const r = przywroc; przywroc = null
    if (r.n > pokazane) pokaz(Math.min(r.n, aktualne.length) - pokazane)
    requestAnimationFrame(() => scrollTo(0, r.y))
  }

  async function uruchom(q, zapis) {
    q = q.trim()
    zamknij()
    if (zapis) history.replaceState(null, '', url(q))
    filtryEl.hidden = !tokeny(q).length
    if (!tokeny(q).length) { aktualne = []; pokazane = 0; lista.innerHTML = ''; wiecej.hidden = true; status.textContent = q ? 'Saisissez un nom ou une marque.' : ''; return }
    if (!d) { status.textContent = 'Chargement du catalogue…'; pokazSzkielet() }
    try { await wczytaj() } catch { ukryjSzkielet(); status.textContent = 'Impossible de charger le catalogue. Actualisez la page.'; return }
    if (wej.value.trim() !== q) return // użytkownik zdążył wpisać coś innego
    aktualne = bezSieci() ? [] : zastosuj(eng.szukaj(q, maskaEf())); pokazane = 0
    ukryjSzkielet()
    if (zapis && aktualne.length) zapamietaj(q)
    status.textContent = aktualne.length
      ? 'Résultats : ' + aktualne.length.toLocaleString('fr-FR') + ' ' + liczba(aktualne.length, 'produit', 'produits', 'produits') + ' pour « ' + q + ' »' + (aktualne.length > 1 ? ', par pertinence.' : '.')
      : !d.n.length ? 'Le catalogue est en préparation. Aucun produit disponible pour le moment.' : 'Aucun résultat pour « ' + q + ' ». ' + (filtryAktywne() ? 'Modifiez les filtres.' : 'Essayez un mot plus court ou le nom de la marque.')
    status.classList.toggle('etq-sin', !aktualne.length)
    lista.innerHTML = ''
    pokaz(KROK)
    wczytajFoto()
    przywrocPrzewiniecie()
  }

  // ── podpowiedzi (wzorzec ARIA combobox + listbox) ──
  function zamknij() { ukryjOst(); clearTimeout(tSug); sug.hidden = true; wej.setAttribute('aria-expanded', 'false'); wej.removeAttribute('aria-activedescendant'); aktywna = -1 }
  function ustaw(k) {
    const o = sug.children
    if (aktywna >= 0 && o[aktywna]) o[aktywna].setAttribute('aria-selected', 'false')
    aktywna = k
    if (k >= 0 && o[k]) { o[k].setAttribute('aria-selected', 'true'); wej.setAttribute('aria-activedescendant', o[k].id); o[k].scrollIntoView({ block: 'nearest' }) }
    else wej.removeAttribute('aria-activedescendant')
  }
  async function podpowiedz() {
    const q = wej.value.trim()
    if (tokeny(q).join('').length < 2) return zamknij()
    try { await wczytaj() } catch { return }
    if (wej.value.trim() !== q) return
    if (bezSieci()) return zamknij()
    sugIdx = eng.szukaj(q, maskaEf()).slice(0, 8)
    if (!sugIdx.length) return zamknij()
    sug.innerHTML = sugIdx.map((i, k) => `<li id="szk-o${k}" role="option" aria-selected="false"><a href="${home}${sciezka(d, i)}" tabindex="-1"><span>${esc(d.n[i])}${d.t[i] ? ' <small>' + esc(d.t[i]) + '</small>' : ''}</span><b>dès ${zl(cenaOd(i))}</b></a></li>`).join('')
    sug.hidden = false; wej.setAttribute('aria-expanded', 'true'); aktywna = -1
    wej.removeAttribute('aria-activedescendant')
  }

  wej.addEventListener('input', () => { ukryjOst(); clearTimeout(tSug); tSug = setTimeout(podpowiedz, 120); if (!wej.value.trim()) pokazOst() })
  wej.addEventListener('focus', () => { wczytaj().catch(() => {}) }, { once: true })
  // En la página del buscador el índice empieza a bajar en cuanto el navegador queda libre, sin esperar al foco.
  ;(window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { wczytaj().catch(() => {}) })
  wej.addEventListener('focus', pokazOst)
  wej.addEventListener('click', pokazOst)
  wej.addEventListener('keydown', e => {
    const otwarte = !sug.hidden, n = sug.children.length
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!otwarte) return podpowiedz(); ustaw(aktywna + 1 >= n ? 0 : aktywna + 1) }
    else if (e.key === 'ArrowUp') { if (!otwarte) return; e.preventDefault(); ustaw(aktywna <= 0 ? n - 1 : aktywna - 1) }
    else if (e.key === 'Escape') { ukryjOst(); if (otwarte) { e.preventDefault(); zamknij() } }
    else if (e.key === 'Enter' && otwarte && aktywna >= 0) { e.preventDefault(); zapamietaj(wej.value); location.href = sug.children[aktywna].querySelector('a').href }
    else if (e.key === 'Home' || e.key === 'End') { /* kursor w polu tekstowym */ }
  })
  sug.addEventListener('mousedown', e => e.preventDefault()) // pole nie traci fokusu przed kliknięciem
  sug.addEventListener('click', () => zapamietaj(wej.value))
  // Atajo «/» (solo con ratón y teclado): enfoca el buscador, salvo que ya se esté escribiendo en un campo.
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
    const t = e.target, tag = t && t.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    e.preventDefault(); wej.focus(); wej.select()
  })
  document.addEventListener('click', e => { if (!kor.contains(e.target) || (!form.contains(e.target))) zamknij() })
  wej.addEventListener('blur', () => setTimeout(() => { if (!form.contains(document.activeElement)) ukryjOst() }, 150))
  ostBox.addEventListener('focusout', () => setTimeout(() => { if (!form.contains(document.activeElement)) ukryjOst() }, 150))
  form.addEventListener('submit', e => { e.preventDefault(); uruchom(wej.value, true) })

  for (const b of pillsEl) b.addEventListener('click', () => {
    const bit = 1n << BigInt(b.dataset.c)
    filtr ^= bit
    b.setAttribute('aria-pressed', String(!!(filtr & bit)))
    if (wej.value.trim()) uruchom(wej.value, true); else history.replaceState(null, '', url(''))
  })
  wiecej.addEventListener('click', () => { const pierwszy = pokazane; pokaz(KROK); const li = lista.children[pierwszy]; if (li) li.querySelector('a').focus({ preventScroll: true }) })

  // ── stan sur adresu (?q=…&sklep=…) ──
  const prm = new URLSearchParams(location.search)
  const q0 = prm.get('q') || ''
  const sklepy = (prm.get('sklep') || '').split(',').filter(Boolean)
  if (sklepy.length) for (const b of pillsEl) {
    if (sklepy.includes(sklepId(b))) { filtr |= 1n << BigInt(b.dataset.c); b.setAttribute('aria-pressed', 'true') }
  }
  const sortP = prm.get('sort'); if (['zl', 'pct', 'jedn'].includes(sortP)) filtryEl.sort.value = sortP
  filtryEl.porown.checked = prm.get('porown') === '1'
  if (zlNum(prm.get('min') || '') != null) filtryEl.min.value = prm.get('min')
  if (zlNum(prm.get('max') || '') != null) filtryEl.max.value = prm.get('max')
  const bezP = (prm.get('bez') || '').split(',').filter(Boolean)
  for (const b of filtryEl.querySelectorAll('input[name=bez]')) b.checked = bezP.includes(b.value)
  odczytajFiltry()
  // «− N +» (katalog.js): esta página solo incluye lista.js y recherche.js, así que se carga aquí.
  if (!global.Katalog && skrypt && skrypt.src) { const sc = document.createElement('script'); sc.src = skrypt.src.replace('recherche.js', 'katalog.js'); sc.onload = () => global.Katalog.sync(lista); document.head.append(sc) }
  wej.value = q0
  if (q0) uruchom(q0, false)
  else { try { wej.focus({ preventScroll: true }) } catch {} }
})(typeof window !== 'undefined' ? window : globalThis)
