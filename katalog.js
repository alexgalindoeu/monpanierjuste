// Catálogo (produits/…) y buscador: «− N +» en los productos que ya están en la lista, ordenar y filtrar las tablas
// y posición de scroll al volver atrás. La lista se lee y se escribe en la misma clave de localStorage que usa lista.js
// ('liste-v1', [{id, n, q}]), sin depender de lista.js.
(function (global) {
  'use strict'
  if (typeof document === 'undefined') return
  const KLUCZ = 'liste-v1', MAX_Q = 99, MAX_POZ = 200
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const liczba = (n, a, b) => n <= 1 ? a : b

  // ───────── Lista: lectura y escritura (mismo formato y límites que lista.js) ─────────
  function czytaj() {
    try {
      const l = JSON.parse(localStorage.getItem(KLUCZ) || '[]')
      if (!Array.isArray(l)) return []
      const wid = new Set()
      return l.filter(x => x && typeof x.id === 'string' && x.id && !wid.has(x.id) && wid.add(x.id))
        .map(x => ({ id: x.id, n: String(x.n || x.id).slice(0, 200), q: Math.min(MAX_Q, Math.max(1, Math.floor(+x.q) || 1)) }))
    } catch { return [] }
  }
  function zapisz(l) {
    try { localStorage.setItem(KLUCZ, JSON.stringify(l)) } catch {}
    // Contador de la cabecera y estado de los botones (lo mismo que hace lista.js tras escribir).
    const suma = l.reduce((a, b) => a + b.q, 0), ids = new Set(l.map(x => x.id))
    for (const e of document.querySelectorAll('[data-lista]')) e.textContent = suma
    for (const b of document.querySelectorAll('[data-dodaj]')) b.setAttribute('aria-pressed', String(ids.has(b.dataset.id)))
    document.dispatchEvent(new Event('lista:zmiana')) // lo escucha barra.js (barra inferior de la lista)
    sync(document)
  }
  let zywy = null
  function ogłos(t) {
    if (!zywy) { zywy = document.createElement('p'); zywy.className = 'lst-sr'; zywy.setAttribute('role', 'status'); zywy.setAttribute('aria-live', 'polite'); document.body.append(zywy) }
    zywy.textContent = ''
    setTimeout(() => { zywy.textContent = t }, 30)
  }

  // ───────── «+ Lista» → «− N +» ─────────
  const przycisk = (id, n) => `<button type="button" class="lst-add kt-add" data-dodaj data-id="${esc(id)}" data-n="${esc(n)}" aria-pressed="false" aria-label="Ajouter à la liste : ${esc(n)}">Liste</button>`
  const stepper = (n, q) => `<span class="lst-qty kt-qty" role="group" aria-label="Quantité dans la liste : ${esc(n)}"><button type="button" data-kq="-1"></button><output>${q}</output><button type="button" data-kq="1" aria-label="Augmenter la quantité : ${esc(n)}">+</button></span>`
  function ustawStepper(g, n, q) {
    g.querySelector('output').textContent = q
    const m = g.querySelector('[data-kq="-1"]')
    m.textContent = '−'
    m.setAttribute('aria-label', (q <= 1 ? 'Retirer de la liste : ' : 'Réduire la quantité : ') + n)
  }
  function sync(root) {
    const mapa = new Map(czytaj().map(x => [x.id, x.q]))
    for (const el of root.querySelectorAll('.kt-q')) {
      const id = el.dataset.id, n = el.dataset.n, q = mapa.get(id) || 0
      let g = el.querySelector('.kt-qty')
      if (!q) { if (g || !el.firstElementChild) el.innerHTML = przycisk(id, n); continue }
      if (!g) { el.innerHTML = stepper(n, q); g = el.querySelector('.kt-qty') }
      ustawStepper(g, n, q)
    }
  }
  // Fase de captura: evita que lista.js trate estos botones como un interruptor «añadir / quitar».
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.kt-q button')
    if (!b) return
    const el = b.closest('.kt-q'), id = el.dataset.id
    e.stopPropagation(); e.preventDefault()
    const l = czytaj(), x = l.find(y => y.id === id)
    if (b.hasAttribute('data-dodaj')) {
      if (x) x.q = Math.min(MAX_Q, x.q + 1)
      else if (l.length >= MAX_POZ) return ogłos('La liste est pleine')
      else l.push({ id, n: String(el.dataset.n || id).slice(0, 200), q: 1 })
      zapisz(l); ogłos('Ajouté à la liste')
      const plus = el.querySelector('[data-kq="1"]'); if (plus) plus.focus()
    } else {
      if (!x) return
      const d = +b.dataset.kq
      if (x.q + d < 1) { zapisz(l.filter(y => y.id !== id)); ogłos('Retiré de la liste'); const a = el.querySelector('[data-dodaj]'); if (a) a.focus() }
      else { x.q = Math.min(MAX_Q, x.q + d); zapisz(l) }
    }
  }, true)
  window.addEventListener('pageshow', () => sync(document))
  window.addEventListener('storage', e => { if (e.key === KLUCZ) sync(document) })

  // ───────── Posición de scroll (sessionStorage) ─────────
  const tryb = () => { try { return performance.getEntriesByType('navigation')[0].type } catch { return '' } }
  function zapamietajPrzewiniecie(klucz, dodatek) {
    const zapisz = () => { try { sessionStorage.setItem(klucz, JSON.stringify({ y: Math.round(scrollY), ...(dodatek ? dodatek() : {}) })) } catch {} }
    addEventListener('pagehide', zapisz)
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href]')) zapisz() }, true)
  }
  function przywroc(klucz) {
    let s = null
    if (tryb() === 'back_forward' || tryb() === 'reload') { try { s = JSON.parse(sessionStorage.getItem(klucz) || 'null') } catch {} }
    return s
  }

  // ───────── Ordenar y filtrar la tabla ─────────
  const tabela = document.querySelector('table[data-kt]'), form = document.querySelector('[data-kt-filtry]')
  if (tabela && form) {
    const tbody = tabela.tBodies[0]
    const wiersze = [...tbody.rows]
    wiersze.forEach((r, i) => {
      r._i = i; r._u = r.dataset.u || ''
      r._e = (r.dataset.p || '').split(',').filter(Boolean).map(s => s.split(':').map(Number))
    })
    const komorki = new Map() // k → celdas de la columna (cabecera y datos)
    for (const c of tabela.querySelectorAll('[data-k]')) { const k = +c.dataset.k; (komorki.get(k) || komorki.set(k, []).get(k)).push(c) }
    const bezBox = [...form.querySelectorAll('input[name="bez"]')]
    const reset = form.querySelector('[data-reset]'), status = form.querySelector('.kt-f-st'), sumBez = form.querySelector('.kt-f-bez summary')
    const RANGA = { kg: 0, l: 1, szt: 2 }
    let ostSort = '', ostBez = ''
    // «Pokaż więcej»: se muestran los primeros PASO productos (tras filtrar y ordenar); el botón descubre PASO más.
    // Sin JS se ven todos (la tabla completa sigue en el HTML para buscadores).
    const PASO = 30
    let limite = PASO
    const wiecej = document.createElement('button')
    wiecej.type = 'button'; wiecej.className = 'kt-wiecej'
    tabela.closest('.kt-wrap').after(wiecej)
    wiecej.addEventListener('click', () => { const prim = [...tbody.rows].find(r => r._ok && r.hidden); limite += PASO; pokaz(); if (prim) { const a = prim.querySelector('a'); if (a) a.focus({ preventScroll: true }) } })
    function pokaz() {
      let n = 0, ukryte = 0
      for (const r of tbody.rows) { if (!r._ok) { r.hidden = true; continue } n++; r.hidden = n > limite; if (r.hidden) ukryte++ }
      wiecej.hidden = !ukryte
      wiecej.textContent = 'Afficher plus (' + ukryte.toLocaleString('fr-FR') + ')'
    }

    const liczbaZl = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x >= 0 ? x : null }
    const stan = () => ({ sort: form.sort.value, porown: form.porown.checked, min: liczbaZl(form.min.value), max: liczbaZl(form.max.value), bez: new Set(bezBox.filter(b => b.checked).map(b => +b.dataset.k)) })
    function doUrl(st) {
      const p = new URLSearchParams(location.search)
      for (const k of ['sort', 'porown', 'min', 'max', 'bez']) p.delete(k)
      if (st.sort) p.set('sort', st.sort)
      if (st.porown) p.set('porown', '1')
      if (st.min != null) p.set('min', form.min.value)
      if (st.max != null) p.set('max', form.max.value)
      const bez = bezBox.filter(b => b.checked).map(b => b.value)
      if (bez.length) p.set('bez', bez.join(','))
      const qs = p.toString()
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash)
    }
    function zUrl() {
      const p = new URLSearchParams(location.search)
      const s = p.get('sort'); if (['zl', 'pct', 'jedn'].includes(s)) form.sort.value = s
      form.porown.checked = p.get('porown') === '1'
      if (liczbaZl(p.get('min') || '') != null) form.min.value = p.get('min')
      if (liczbaZl(p.get('max') || '') != null) form.max.value = p.get('max')
      const bez = new Set((p.get('bez') || '').split(',').filter(Boolean))
      for (const b of bezBox) b.checked = bez.has(b.value)
    }

    function przelicz() {
      const st = stan(), bezKlucz = [...st.bez].sort().join(',')
      const zmianaBez = bezKlucz !== ostBez
      let ile = 0
      for (const r of wiersze) {
        const e = r._e.filter(x => !st.bez.has(x[0]))
        let ok = e.length > 0 && (!st.porown || e.length > 1)
        let lo = 0, hi = 0, jed = Infinity
        if (e.length) { lo = Infinity; for (const x of e) { if (x[1] < lo) lo = x[1]; if (x[1] > hi) hi = x[1]; if (x[2] > 0 && x[2] < jed) jed = x[2] } }
        if (ok && st.min != null && lo < Math.round(st.min * 100)) ok = false
        if (ok && st.max != null && lo > Math.round(st.max * 100)) ok = false
        r._ok = ok
        r._s = { zl: e.length > 1 ? hi - lo : 0, pct: e.length > 1 && hi ? (hi - lo) / hi : 0, jedn: jed }
        if (ok) ile++
        // La mejor celda se marca solo entre las cadenas no excluidas.
        if (zmianaBez) for (const td of r.querySelectorAll('td[data-k]:not(.kt-no)')) td.classList.toggle('kt-best', e.length > 1 && !st.bez.has(+td.dataset.k) && r._e.find(x => x[0] === +td.dataset.k)[1] === lo)
      }
      if (zmianaBez) { ostBez = bezKlucz; for (const [k, cs] of komorki) for (const c of cs) c.hidden = st.bez.has(k) }
      if (st.sort !== ostSort) {
        ostSort = st.sort
        const kopia = wiersze.slice()
        if (st.sort === 'zl') kopia.sort((a, b) => b._s.zl - a._s.zl || a._i - b._i)
        else if (st.sort === 'pct') kopia.sort((a, b) => b._s.pct - a._s.pct || a._i - b._i)
        else if (st.sort === 'jedn') kopia.sort((a, b) => (a._s.jedn === Infinity) - (b._s.jedn === Infinity) || (RANGA[a._u] ?? 3) - (RANGA[b._u] ?? 3) || a._s.jedn - b._s.jedn || a._i - b._i)
        else kopia.sort((a, b) => a._i - b._i)
        const f = document.createDocumentFragment()
        for (const r of kopia) f.append(r)
        tbody.append(f)
      }
      pokaz()
      const aktywne = st.sort || st.porown || st.min != null || st.max != null || st.bez.size
      reset.hidden = !aktywne
      sumBez.textContent = st.bez.size ? 'Exclure des enseignes (' + st.bez.size + ')' : 'Exclure des enseignes'
      status.textContent = aktywne ? (ile ? 'Affichage : ' + ile.toLocaleString('fr-FR') + ' sur ' + wiersze.length.toLocaleString('fr-FR') + ' ' + liczba(wiersze.length, 'produitu', 'produits', 'produits') + '.' : 'Aucun produit pour ces filtres.') : ''
      return st
    }

    let t = 0
    const zmiana = () => { clearTimeout(t); t = setTimeout(() => { limite = PASO; doUrl(przelicz()) }, 150) }
    form.addEventListener('input', zmiana)
    form.addEventListener('change', () => { clearTimeout(t); limite = PASO; doUrl(przelicz()) })
    form.addEventListener('submit', e => e.preventDefault())
    reset.addEventListener('click', () => { form.reset(); limite = PASO; doUrl(przelicz()); form.sort.focus() })

    const KLUCZ_Y = 'kt-y:' + location.pathname
    history.scrollRestoration = 'manual'
    zUrl()
    const s = przywroc(KLUCZ_Y)
    if (s && s.limite > PASO) limite = s.limite
    przelicz()
    if (s) requestAnimationFrame(() => scrollTo(0, s.y))
    zapamietajPrzewiniecie(KLUCZ_Y, () => ({ limite }))
  }

  sync(document)
  global.Katalog = { sync }
})(window)
