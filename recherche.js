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
    const H = new Array(N), S = new Array(N), maska = new Uint32Array(N), min = new Uint32Array(N), ile = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      const nt = tokeny(d.n[i])
      S[i] = nt.join(' ')
      H[i] = ' ' + (d.t[i] ? nt.concat(tokeny(d.t[i])) : nt).join(' ') + ' '
      let m = 0, lo = 1e9
      for (const e of d.p[i]) { m |= 1 << (e & 15); lo = Math.min(lo, e >> 4) }
      maska[i] = m; min[i] = lo
      let c = 0; for (let x = m; x; x &= x - 1) c++
      ile[i] = c
    }
    const cena = (i, filtr) => {
      if (!filtr) return min[i]
      let lo = 1e9
      for (const e of d.p[i]) if (filtr & (1 << (e & 15))) lo = Math.min(lo, e >> 4)
      return lo
    }
    function dopasuj(slowa, filtr) {
      const frazy = slowa.map(w => ' ' + w), wyn = []
      const fraza = slowa.join(' ')
      for (let i = 0; i < N; i++) {
        if (filtr && !(maska[i] & filtr)) continue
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

  const API = { norm, tokeny, slugify, silnik, sciezka, segment, zl, liczba }
  if (typeof module !== 'undefined') module.exports = API
  if (typeof document === 'undefined') return
  global.Szukaj = API

  // ───────── Interfaz ─────────
  const kor = document.getElementById('szk')
  if (!kor) return
  const $ = id => document.getElementById(id)
  const wej = $('szk-q'), form = $('szk-form'), sug = $('szk-sug'), lista = $('szk-list'), status = $('szk-status'), wiecej = $('szk-more')
  const pillsEl = [...kor.querySelectorAll('.szk-pill')]
  const KROK = 40
  let d = null, eng = null, foto = null, ladowanie = null, filtr = 0, aktualne = [], pokazane = 0, tSug = 0, aktywna = -1, sugIdx = []

  function wczytaj() {
    if (ladowanie) return ladowanie
    ladowanie = fetch(kor.dataset.indeks).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).then(j => {
      d = j; eng = silnik(j); return j
    })
    ladowanie.catch(() => { ladowanie = null })
    return ladowanie
  }
  function wczytajFoto() {
    if (foto || !d) return
    foto = []
    fetch(kor.dataset.fotos).then(r => r.json()).then(f => {
      foto = f
      for (const im of lista.querySelectorAll('img[data-i]')) { const u = fotoUrl(+im.dataset.i); if (u) { im.src = u; im.classList.remove('szk-bez') } }
    }).catch(() => { foto = null })
  }
  const fotoUrl = i => foto && foto[i] ? d.u + foto[i] : ''
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const home = kor.dataset.home
  const logo = c => d.l[c] ? `<img src="${home}brands/${d.l[c]}" alt="" title="${esc(d.c[c])}" width="20" height="20">` : `<span class="szk-lg-txt">${esc(d.c[c])}</span>`
  const lancuchy = i => d.p[i].map(e => e & 15)

  function cenaOd(i) { return eng.cena(i, filtr) }

  function rzad(i) {
    const ch = [...new Set(lancuchy(i))], u = fotoUrl(i)
    const nazwy = ch.map(c => d.c[c]).join(', ')
    const idp = segment(d, i), nazwaLista = d.n[i] + (d.t[i] ? ' ' + d.t[i] : '')
    return `<li class="szk-item"><a href="${home}${sciezka(d, i)}"><span class="szk-ph">${u ? `<img src="${esc(u)}" data-i="${i}" alt="" width="48" height="48" loading="lazy">` : `<img data-i="${i}" alt="" width="48" height="48" loading="lazy">`}</span>` +
      `<span class="szk-nm"><strong>${esc(d.n[i])}</strong>${d.t[i] ? `<small>${esc(d.t[i])}</small>` : ''}</span>` +
      `<span class="szk-pr"><b>dès ${zl(cenaOd(i))}</b><span class="szk-lg" aria-hidden="true">${ch.map(logo).join('')}</span><span class="szk-sr">Enseignes : ${esc(nazwy)}</span></span></a>` +
      `<button type="button" class="lst-add" data-dodaj data-id="${esc(idp)}" data-n="${esc(nazwaLista)}" aria-pressed="${!!(global.Lista && global.Lista.ma(idp))}" aria-label="Ajouter à la liste : ${esc(nazwaLista)}">Ajouter à la liste</button></li>`
  }

  function pokaz(n) {
    const od = pokazane
    pokazane = Math.min(aktualne.length, od + n)
    if (!od) lista.innerHTML = ''
    lista.insertAdjacentHTML('beforeend', aktualne.slice(od, pokazane).map(rzad).join(''))
    for (const im of lista.querySelectorAll('img:not([src])')) im.removeAttribute('loading'), im.classList.add('szk-bez')
    wiecej.hidden = pokazane >= aktualne.length
    wiecej.textContent = 'Afficher plus (' + (aktualne.length - pokazane).toLocaleString('fr-FR') + ')'
  }

  const sklepId = b => norm(b.textContent.trim()).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  function url(q) {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    const s = pillsEl.filter(b => filtr & (1 << +b.dataset.c)).map(sklepId)
    if (s.length) p.set('enseigne', s.join(','))
    return location.pathname + (p.toString() ? '?' + p : '')
  }

  async function uruchom(q, zapis) {
    q = q.trim()
    zamknij()
    if (zapis) history.replaceState(null, '', url(q))
    if (!tokeny(q).length) { aktualne = []; pokazane = 0; lista.innerHTML = ''; wiecej.hidden = true; status.textContent = q ? 'Saisissez le nom ou la marque d’un produit.' : ''; return }
    if (!d) status.textContent = 'Chargement de la base de produits…'
    try { await wczytaj() } catch { status.textContent = 'Impossible de charger la base de produits. Rechargez la page et réessayez.'; return }
    if (wej.value.trim() !== q) return // el usuario ya ha escrito otra cosa
    aktualne = eng.szukaj(q, filtr); pokazane = 0
    status.textContent = aktualne.length
      ? aktualne.length.toLocaleString('fr-FR') + ' ' + liczba(aktualne.length, 'produit trouvé', 'produits trouvés') + ' pour « ' + q + ' »' + (aktualne.length > 1 ? ', du plus pertinent au moins pertinent.' : '.')
      : 'Aucun résultat pour « ' + q + ' ». Essayez un mot plus court ou seulement la marque.'
    lista.innerHTML = ''
    pokaz(KROK)
    wczytajFoto()
  }

  // ── sugerencias (patrón ARIA combobox + listbox) ──
  function zamknij() { clearTimeout(tSug); sug.hidden = true; wej.setAttribute('aria-expanded', 'false'); wej.removeAttribute('aria-activedescendant'); aktywna = -1 }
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
    sugIdx = eng.szukaj(q, filtr).slice(0, 8)
    if (!sugIdx.length) return zamknij()
    sug.innerHTML = sugIdx.map((i, k) => `<li id="szk-o${k}" role="option" aria-selected="false"><a href="${home}${sciezka(d, i)}" tabindex="-1"><span>${esc(d.n[i])}${d.t[i] ? ' <small>' + esc(d.t[i]) + '</small>' : ''}</span><b>dès ${zl(cenaOd(i))}</b></a></li>`).join('')
    sug.hidden = false; wej.setAttribute('aria-expanded', 'true'); aktywna = -1
    wej.removeAttribute('aria-activedescendant')
  }

  wej.addEventListener('input', () => { clearTimeout(tSug); tSug = setTimeout(podpowiedz, 120) })
  wej.addEventListener('focus', () => { wczytaj().catch(() => {}) }, { once: true })
  wej.addEventListener('keydown', e => {
    const otwarte = !sug.hidden, n = sug.children.length
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!otwarte) return podpowiedz(); ustaw(aktywna + 1 >= n ? 0 : aktywna + 1) }
    else if (e.key === 'ArrowUp') { if (!otwarte) return; e.preventDefault(); ustaw(aktywna <= 0 ? n - 1 : aktywna - 1) }
    else if (e.key === 'Escape') { if (otwarte) { e.preventDefault(); zamknij() } }
    else if (e.key === 'Enter' && otwarte && aktywna >= 0) { e.preventDefault(); location.href = sug.children[aktywna].querySelector('a').href }
    else if (e.key === 'Home' || e.key === 'End') { /* cursor en el campo de texto */ }
  })
  sug.addEventListener('mousedown', e => e.preventDefault()) // el campo no pierde el foco antes del clic
  document.addEventListener('click', e => { if (!kor.contains(e.target) || (!form.contains(e.target))) zamknij() })
  form.addEventListener('submit', e => { e.preventDefault(); uruchom(wej.value, true) })

  for (const b of pillsEl) b.addEventListener('click', () => {
    const bit = 1 << +b.dataset.c
    filtr ^= bit
    b.setAttribute('aria-pressed', String(!!(filtr & bit)))
    if (wej.value.trim()) uruchom(wej.value, true); else history.replaceState(null, '', url(''))
  })
  wiecej.addEventListener('click', () => { const pierwszy = pokazane; pokaz(KROK); const li = lista.children[pierwszy]; if (li) li.querySelector('a').focus({ preventScroll: true }) })

  // ── estado desde la dirección (?q=…&enseigne=…) ──
  const prm = new URLSearchParams(location.search)
  const q0 = prm.get('q') || ''
  const sklepy = (prm.get('enseigne') || '').split(',').filter(Boolean)
  if (sklepy.length) for (const b of pillsEl) {
    if (sklepy.includes(sklepId(b))) { filtr |= 1 << +b.dataset.c; b.setAttribute('aria-pressed', 'true') }
  }
  wej.value = q0
  if (q0) uruchom(q0, false)
  else { try { wej.focus({ preventScroll: true }) } catch {} }
})(typeof window !== 'undefined' ? window : globalThis)
