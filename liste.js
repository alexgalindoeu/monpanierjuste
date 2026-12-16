// Lista de la compra: se guarda en localStorage ('liste-v1'), botones «Ajouter à la liste» y página liste/ con la comparación de la lista entera por enseigne.
// oblicz() es pura (sin DOM) para poder probarla en Node.
(function (global) {
  'use strict'
  const KLUCZ = 'liste-v1', MAX_Q = 99, MAX_POZ = 200
  const zl = g => (g / 100).toFixed(2).replace('.', ',') + '\u00a0€'
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const brakuje = n => n + (n <= 1 ? ' produit manquant' : ' produits manquants')

  // ───────── Guardado ─────────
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
    odswiez()
    for (const f of sluchacze) f()
  }
  const sluchacze = []
  const ma = id => czytaj().some(x => x.id === id)
  function dodaj(id, n) {
    const l = czytaj(), x = l.find(y => y.id === id)
    if (x) { x.q = Math.min(MAX_Q, x.q + 1); zapisz(l); return true }
    if (l.length >= MAX_POZ) return false
    l.push({ id, n: String(n || id).slice(0, 200), q: 1 }); zapisz(l); return true
  }
  const usun = id => zapisz(czytaj().filter(x => x.id !== id))
  function zmien(id, d) {
    const l = czytaj(), x = l.find(y => y.id === id)
    if (!x) return
    x.q = Math.min(MAX_Q, Math.max(1, x.q + d)); zapisz(l)
  }

  // ───────── Cálculos ─────────
  // d: índice del buscador; idx: Map id → nº de producto en el índice; strefa: Set de nombres de enseigne o null.
  // Para cada enseigne: suma de precio × cantidad de los productos que tiene, y lista de los que faltan.
  function oblicz(d, lista, idx, strefa) {
    const znane = [], nieznane = []
    for (const it of lista) { const i = idx.get(it.id); if (i === undefined) nieznane.push(it); else znane.push({ it, i }) }
    const wyn = []
    for (let c = 0; c < d.c.length; c++) {
      let suma = 0, ma = 0
      const brak = []
      for (const { it, i } of znane) {
        let cena = null
        for (const e of d.p[i]) if ((e & 15) === c) { const v = e >> 4; if (cena === null || v < cena) cena = v }
        if (cena === null) brak.push(it); else { suma += cena * it.q; ma++ }
      }
      if (!ma) continue
      wyn.push({ c, suma, ma, brak, pelny: !brak.length, poza: strefa ? !strefa.has(d.c[c]) : false })
    }
    // Primero las de la zona; luego las que tienen la lista entera (de la más barata), luego las que menos faltas tienen.
    wyn.sort((a, b) => a.poza - b.poza || a.brak.length - b.brak.length || a.suma - b.suma || a.c - b.c)
    const naj = wyn.find(w => w.pelny && !w.poza)
    return { znane, nieznane, wyn, naj: naj || null }
  }

  // ───────── Estado común (contador de la cabecera, botones) ─────────
  function odswiez() {
    if (typeof document === 'undefined') return
    const l = czytaj()
    const suma = l.reduce((a, b) => a + b.q, 0)
    for (const e of document.querySelectorAll('[data-lista]')) e.textContent = suma
    const ids = new Set(l.map(x => x.id))
    for (const b of document.querySelectorAll('[data-dodaj]')) b.setAttribute('aria-pressed', String(ids.has(b.dataset.id)))
  }
  let zywy = null
  function anunciar(t) {
    if (!zywy) { zywy = document.createElement('p'); zywy.className = 'lst-sr'; zywy.setAttribute('role', 'status'); zywy.setAttribute('aria-live', 'polite'); document.body.append(zywy) }
    zywy.textContent = ''
    setTimeout(() => { zywy.textContent = t }, 30)
  }

  const API = { KLUCZ, czytaj, dodaj, usun, zmien, ma, oblicz, zl }
  if (typeof module !== 'undefined') module.exports = API
  if (typeof document === 'undefined') return
  global.Lista = API

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dodaj]')
    if (!b) return
    const id = b.dataset.id
    if (ma(id)) { usun(id); anunciar('Retiré de la liste') }
    else anunciar(dodaj(id, b.dataset.n) ? 'Ajouté à la liste' : 'La liste est pleine')
  })
  // ───────── Favoris (productos y enseigne), solo en este navegador ─────────
  const UL = 'favoris-v1', SIEC = 'enseigne-preferee-v1', MAX_UL = 100
  function czytajUl() {
    try {
      const l = JSON.parse(localStorage.getItem(UL) || '[]')
      return Array.isArray(l) ? l.filter(x => x && typeof x.id === 'string' && typeof x.h === 'string' && /^produits\//.test(x.h)).slice(0, MAX_UL) : []
    } catch { return [] }
  }
  const zapiszUl = l => { try { localStorage.setItem(UL, JSON.stringify(l)) } catch {} pokazUl() }
  const czytajSiec = () => { try { return localStorage.getItem(SIEC) || '' } catch { return '' } }
  function pokazUl() {
    const ids = new Set(czytajUl().map(x => x.id)), s = czytajSiec()
    for (const b of document.querySelectorAll('[data-ulub]')) b.setAttribute('aria-pressed', String(ids.has(b.dataset.id)))
    for (const b of document.querySelectorAll('[data-siec-ulub]')) b.setAttribute('aria-pressed', String(b.dataset.siecUlub === s))
    for (const e of document.querySelectorAll('[data-siec]')) e.classList.toggle('ulubiona-siec', !!s && e.dataset.siec === s)
    const box = document.getElementById('lst-ulub')
    if (box) {
      const l = czytajUl(), home = box.dataset.home || ''
      box.innerHTML = l.length ? '<h2 class="lst-h2">Favoris</h2><ul class="lst-ulub">' + l.map(x =>
        `<li><a href="${home}${esc(x.h)}">${esc(x.n)}</a><button type="button" class="lst-add" data-dodaj data-id="${esc(x.id)}" data-n="${esc(x.n)}" aria-pressed="${ma(x.id)}" aria-label="Ajouter à la liste : ${esc(x.n)}">Liste</button><button type="button" class="ul-rm" data-ulub data-id="${esc(x.id)}" data-n="${esc(x.n)}" data-h="${esc(x.h)}" aria-pressed="true" aria-label="Retirer des favoris : ${esc(x.n)}">×</button></li>`).join('') + '</ul>' : ''
    }
  }
  document.addEventListener('click', e => {
    const u = e.target.closest('[data-ulub]')
    if (u) {
      const l = czytajUl(), id = u.dataset.id
      if (l.some(x => x.id === id)) { zapiszUl(l.filter(x => x.id !== id)); anunciar('Retiré des favoris') }
      else if (l.length >= MAX_UL) anunciar('Vous avez déjà ' + MAX_UL + ' produits favoris')
      else { l.unshift({ id, n: String(u.dataset.n || id).slice(0, 200), h: u.dataset.h }); zapiszUl(l); anunciar('Ajouté aux favoris') }
      return
    }
    const s = e.target.closest('[data-siec-ulub]')
    if (s) {
      const teraz = czytajSiec() === s.dataset.siecUlub ? '' : s.dataset.siecUlub
      try { teraz ? localStorage.setItem(SIEC, teraz) : localStorage.removeItem(SIEC) } catch {}
      pokazUl(); anunciar(teraz ? 'Enseigne préférée : ' + teraz : 'Enseigne préférée retirée')
    }
  })
  sluchacze.push(pokazUl)

  window.addEventListener('storage', e => { if (e.key === KLUCZ) { odswiez(); for (const f of sluchacze) f() } else if (e.key === UL || e.key === SIEC) pokazUl() })
  odswiez()
  pokazUl()

  // ───────── Página liste/ ─────────
  const kor = document.getElementById('lst')
  if (!kor) return
  const home = kor.dataset.home
  const elH = document.getElementById('lst-h'), elItems = document.getElementById('lst-items'), elSklepy = document.getElementById('lst-sklepy'), status = document.getElementById('lst-status')
  let d = null, idx = null, blad = false, ladowanie = null

  function strefa() {
    try { const z = JSON.parse(localStorage.getItem('zone-v1') || 'null'); return z && Array.isArray(z.sieci) ? { n: z.n, s: new Set(z.sieci) } : null } catch { return null }
  }
  function wczytaj() {
    if (ladowanie) return ladowanie
    ladowanie = fetch(kor.dataset.indeks).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).then(j => {
      d = j; idx = new Map()
      for (let i = 0; i < j.n.length; i++) idx.set(global.Szukaj.segment(j, i), i)
    })
    ladowanie.catch(() => { ladowanie = null; blad = true })
    return ladowanie
  }

  function wiersze(l) {
    return '<ul class="lst-items">' + l.map(x => {
      const i = idx ? idx.get(x.id) : undefined
      const nm = i === undefined ? esc(x.n) : `<a href="${home}${global.Szukaj.sciezka(d, i)}">${esc(x.n)}</a>`
      const nota = idx && i === undefined ? '<small>Ce produit n’est plus dans la base : il n’est pas compté dans les totaux.</small>' : ''
      const n = esc(x.n)
      return `<li class="lst-item" data-id="${esc(x.id)}"><span class="lst-nm">${nm}${nota}</span>` +
        `<span class="lst-qty" role="group" aria-label="Quantité : ${n}"><button type="button" data-a="-" aria-label="Diminuer la quantité : ${n}"${x.q <= 1 ? ' disabled' : ''}>−</button><output>${x.q}</output><button type="button" data-a="+" aria-label="Augmenter la quantité : ${n}"${x.q >= MAX_Q ? ' disabled' : ''}>+</button></span>` +
        `<button type="button" class="lst-rm" data-a="x" aria-label="Retirer de la liste : ${n}">Retirer</button></li>`
    }).join('') + '</ul>'
  }

  function karta(w, naj) {
    const z = strefa()
    const nazwa = esc(d.c[w.c])
    const roznica = w.pelny && naj && w !== naj && !w.poza ? `<span class="lst-diff">+${zl(w.suma - naj.suma)}</span>` : ''
    const brak = w.brak.length ? `<details class="lst-brak"><summary>${brakuje(w.brak.length)}</summary><ul>${w.brak.map(x => `<li>${esc(x.n)}</li>`).join('')}</ul></details>` : ''
    return `<li class="lst-chain${w === naj ? ' lst-best' : ''}${w.poza ? ' lst-out' : ''}"${w.poza && z ? ` title="Aucun magasin de cette enseigne dans le département : ${esc(z.n)}"` : ''}>` +
      `<span class="lst-logo">${d.l[w.c] ? `<img src="${home}brands/${d.l[w.c]}" alt="" width="28" height="28">` : ''}</span>` +
      `<span class="lst-who"><b>${nazwa}</b>${w === naj ? '<em class="lst-flag">Le moins cher</em>' : ''}${w.poza ? '<em class="lst-flag lst-flag-out">Hors de votre zone</em>' : ''}` +
      `<small>${w.pelny ? 'A tous les produits de la liste' : 'A ' + w.ma + ' produit' + (w.ma > 1 ? 's' : '') + ' sur ' + (w.ma + w.brak.length)}</small>${brak}</span>` +
      `<span class="lst-sum"><b>${zl(w.suma)}</b>${w.pelny ? roznica : '<small>total des seuls produits disponibles</small>'}</span></li>`
  }

  function sklepy(l) {
    if (!l.length) return ''
    if (blad) return '<p class="lst-info">Impossible de charger les prix. Rechargez la page et réessayez.</p>'
    if (!d) return '<p class="lst-info">Chargement des prix…</p>'
    const z = strefa()
    const r = oblicz(d, l, idx, z ? z.s : null)
    if (!r.znane.length) return '<p class="lst-info">Aucun produit de la liste n’est encore dans la base de prix. Retirez-les et ajoutez-les de nouveau depuis la recherche.</p>'
    const grupy = [
      ['Enseignes avec toute la liste', r.wyn.filter(w => !w.poza && w.pelny)],
      ['Enseignes où il manque quelque chose', r.wyn.filter(w => !w.poza && !w.pelny)],
      ['Hors de votre zone' + (z && z.n ? ' (' + esc(z.n) + ')' : ''), r.wyn.filter(w => w.poza)]
    ].filter(g => g[1].length)
    const podsumowanie = r.naj
      ? `<p class="lst-lead">Le moins cher : <strong>${esc(d.c[r.naj.c])}</strong>, ${zl(r.naj.suma)} pour toute la liste.</p>`
      : '<p class="lst-lead">Aucune enseigne de votre zone n’a tous les produits de la liste.</p>'
    const dat = d.fecha ? new Date(d.fecha + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
    return `<h2 class="lst-h2">Comparaison des enseignes</h2>${podsumowanie}` +
      grupy.map(([t, a]) => `<h3 class="lst-h3">${t}</h3><ol class="lst-chains">${a.map(w => karta(w, r.naj)).join('')}</ol>`).join('') +
      `<p class="note">Les prix sont indicatifs et peuvent varier selon le magasin et la ville.${dat ? ' Prix au ' + dat + '.' : ''}</p>`
  }

  function rysuj() {
    const l = czytaj()
    if (!l.length) {
      elItems.innerHTML = `<div class="lst-empty"><p><strong>Votre liste est vide.</strong></p><p>Trouvez des produits dans la recherche et ajoutez-les avec le bouton « Ajouter à la liste ». Vous verrez ici dans quelle enseigne la liste complète revient le moins cher.</p><a class="lst-cta" href="${home}recherche/">Aller à la recherche →</a></div>`
      elSklepy.innerHTML = ''
      return
    }
    elItems.innerHTML = wiersze(l) + '<p><button type="button" class="lst-clear" data-a="clear">Vider la liste</button></p>'
    elSklepy.innerHTML = sklepy(l)
  }

  function fokus(id, a) {
    for (const li of elItems.querySelectorAll('.lst-item')) if (li.dataset.id === id) { const b = li.querySelector(`[data-a="${a}"]:not([disabled])`) || li.querySelector('[data-a]:not([disabled])'); if (b) return b.focus() }
    if (elH) elH.focus()
  }

  kor.addEventListener('click', e => {
    const b = e.target.closest('[data-a]')
    if (!b) return
    const li = b.closest('.lst-item'), a = b.dataset.a
    if (a === 'clear') {
      if (!confirm('Retirer tous les produits de la liste ?')) return
      zapisz([]); if (elH) elH.focus(); status.textContent = 'La liste a été vidée.'; return
    }
    if (!li) return
    const id = li.dataset.id, x = czytaj().find(y => y.id === id)
    if (!x) return
    if (a === 'x') { usun(id); if (elH) elH.focus(); status.textContent = 'Retiré de la liste : ' + x.n; return }
    zmien(id, a === '+' ? 1 : -1)
    const nowa = czytaj().find(y => y.id === id)
    status.textContent = x.n + ', quantité : ' + (nowa ? nowa.q : 0)
    fokus(id, a)
  })
  sluchacze.push(rysuj)

  rysuj()
  if (czytaj().length) wczytaj().then(rysuj, rysuj)
})(typeof window !== 'undefined' ? window : globalThis)
