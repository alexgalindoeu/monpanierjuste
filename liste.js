// Liste de courses : zapis w localStorage ('liste-v1'), przyciski «Dodaj do listy» i strona liste/ sur porównaniem całej listy w sieciach.
// oblicz() jest czysta (bez DOM), żeby można ją było sprawdzić w Node.
(function (global) {
  'use strict'
  const KLUCZ = 'liste-v1', CENY = 'lista-ceny-v1', ZAK = 'lista-zakupy-v1', MAX_Q = 99, MAX_POZ = 200
  const zl = g => (g / 100).toFixed(2).replace('.', ',') + ' €'
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const brakuje = n => 'Il manque ' + n + (n === 1 ? ' produit' : ' produits')

  // ───────── Zapis ─────────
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
    if (typeof document !== 'undefined') document.dispatchEvent(new Event('lista:zmiana')) // lo escucha barra.js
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

  // ───────── Obliczenia ─────────
  // d: indeks wyszukiwarki; idx: Map id → numer produitu w indeksie; strefa: Set nazw sieci albo null.
  // Dla każdej sieci: suma cen × ilość dla produits, które sieć ma, oraz lista brakujących.
  function oblicz(d, lista, idx, strefa) {
    const znane = [], nieznane = []
    for (const it of lista) { const i = idx.get(it.id); if (i === undefined) nieznane.push(it); else znane.push({ it, i }) }
    const wyn = []
    for (let c = 0; c < d.c.length; c++) {
      let suma = 0, ma = 0
      const brak = []
      for (const { it, i } of znane) {
        let cena = null
        for (const e of d.p[i]) if ((e & 255) === c) { const v = e >> 8; if (cena === null || v < cena) cena = v }
        if (cena === null) brak.push(it); else { suma += cena * it.q; ma++ }
      }
      if (!ma) continue
      wyn.push({ c, suma, ma, brak, pelny: !brak.length, poza: strefa ? !strefa.has(d.c[c]) : false })
    }
    // W strefie przed spoza strefy; potem sieci sur całą listą (od najtańszej), potem sur najmniejszą liczbą braków.
    wyn.sort((a, b) => a.poza - b.poza || a.brak.length - b.brak.length || a.suma - b.suma || a.c - b.c)
    const naj = wyn.find(w => w.pelny && !w.poza)
    return { znane, nieznane, wyn, naj: naj || null }
  }

  // ───────── Stan wspólny (licznik w nagłówku, przyciski) ─────────
  function odswiez() {
    if (typeof document === 'undefined') return
    const l = czytaj()
    const suma = l.reduce((a, b) => a + b.q, 0)
    for (const e of document.querySelectorAll('[data-lista]')) e.textContent = suma
    const ids = new Set(l.map(x => x.id))
    for (const b of document.querySelectorAll('[data-dodaj]')) b.setAttribute('aria-pressed', String(ids.has(b.dataset.id)))
  }
  let zywy = null
  function ogłos(t) {
    if (!zywy) { zywy = document.createElement('p'); zywy.className = 'lst-sr'; zywy.setAttribute('role', 'status'); zywy.setAttribute('aria-live', 'polite'); document.body.append(zywy) }
    zywy.textContent = ''
    setTimeout(() => { zywy.textContent = t }, 30)
  }

  // ───────── Funkcje czyste: link do listy, tekst, wklejanie ─────────
  // Los artículos libres viajan únicamente en el fragmento del enlace compartido.
  const libre = n => 'libre_' + encodeURIComponent(n.normalize('NFC')).replace(/'/g,'%27')
  const ID_OK = /^[a-z0-9][a-z0-9-]{0,119}$/
  const lim = q => Math.min(MAX_Q, Math.max(1, Math.floor(+q) || 1))
  // Lista w adresie: «l=id:ilość,id,…» (ilość 1 się pomija). Nazwy nie jadą w linku: wracają sur indeksu cen.
  const kodujLink = l => 'l=' + l.filter(x => (ID_OK.test(x.id) || x.id === libre(x.n))).map(x => x.q > 1 ? x.id + ':' + x.q : x.id).join(',')
  function dekodujLink(h) {
    const m = /^#?l=([^&]*)/.exec(h || '')
    if (!m) return null
    const wid = new Set(), out = []
    for (const s of m[1].split(',')) {
      const k = s.indexOf(':'), id = k < 0 ? s : s.slice(0, k)
      let n = id
      if (id.startsWith('libre_')) {
        try { n = decodeURIComponent(id.slice(6)) } catch { continue }
        if (!n.trim() || n.length > 100 || libre(n) !== id) continue
      } else if (!ID_OK.test(id)) continue
      if (wid.has(id)) continue
      wid.add(id); out.push({ id, n, q: k < 0 ? 1 : lim(s.slice(k + 1)) })
      if (out.length >= MAX_POZ) break
    }
    return out
  }
  // Zastąp (b = false) albo połącz (ilości się sumują) listę obecną sur przychodzącą.
  function polacz(obecna, nowa, zastap) {
    if (zastap) return nowa.slice(0, MAX_POZ)
    const w = obecna.map(x => ({ ...x }))
    for (const y of nowa) {
      const x = w.find(z => z.id === y.id)
      if (x) x.q = Math.min(MAX_Q, x.q + y.q)
      else if (w.length < MAX_POZ) w.push({ ...y })
    }
    return w
  }
  // Cena najtańszej oferty produitu w sieci c (w groszach) albo null.
  function cenaW(d, i, c) {
    let v = null
    for (const e of d.p[i]) if ((e & 255) === c) { const p = e >> 8; if (v === null || p < v) v = p }
    return v
  }
  // Lista jako tekst do wklejenia (wiadomość, notatka). Gdy znamy sieć (w), produits sur jej cenami są pod nagłówkiem sieci.
  function tekst(l, d, idx, w) {
    const wiersz = (x, cena) => '• ' + x.n + (x.q > 1 ? ' × ' + x.q : '') + (cena === null || cena === undefined ? '' : ' — ' + zl(cena * x.q))
    const sk = ['Liste de courses (On achète quoi ?)']
    if (!w || !d) { sk.push('', ...l.map(x => wiersz(x))); return sk.join('\n') }
    const tu = [], brak = []
    for (const x of l) {
      const i = idx.get(x.id), c = i === undefined ? null : cenaW(d, i, w.c)
      if (c === null) brak.push(x); else tu.push([x, c])
    }
    sk.push('', d.c[w.c] + (w.pelny ? ' (meilleur prix pour la liste complète)' : ''))
    sk.push(...tu.map(([x, c]) => wiersz(x, c)))
    sk.push('Total : ' + zl(tu.reduce((a, [x, c]) => a + c * x.q, 0)))
    if (brak.length) sk.push('', 'Indisponible dans cette enseigne :', ...brak.map(x => wiersz(x)))
    sk.push('', 'Prix indicatifs' + (d.fecha ? ' du ' + d.fecha.split('-').reverse().join('.') : '') + '.')
    return sk.join('\n')
  }
  // Jedna linia wklejonego tekstu → { q, tekst }. «mleko 2», «2 x mleko», «- chleb», ale «woda 1,5 l» i «mleko 3,2%» zostają bez zmian.
  const JEDN_PO = /^(l|ml|g|kg|cl|pièces?|pcs?|litr\w*|proc|%)\b/i
  function parsujLinie(s) {
    let t = String(s).replace(/^\s*(?:\[[ xX]?\]|[-*•–·]|\d{1,2}[.)])\s+/, '').replace(/\s+/g, ' ').trim()
    let q = 1, m
    if ((m = /^(\d{1,2})\s*(?:x|×|pcs?\.?)\s*(.+)$/i.exec(t)) || ((m = /^(\d{1,2})\s+(.+)$/.exec(t)) && !JEDN_PO.test(m[2]))) { q = lim(m[1]); t = m[2] }
    else if ((m = /^(.*\S)\s+(?:x\s*)?(\d{1,2})\s*(?:x|pcs?\.?)?$/i.exec(t)) && !/\d[,.]$/.test(m[1])) { q = lim(m[2]); t = m[1] }
    return { q, tekst: t.slice(0, 100) }
  }
  const parsujTekst = s => String(s).split(/\r?\n/).map(parsujLinie).filter(x => /[\p{L}\d]/u.test(x.tekst)).slice(0, 100)

  // Los totales de tienda nunca combinan observaciones de establecimientos distintos.
  function parMagasin(d, liste, idx, dep) {
    const totaux = new Map()
    for (const article of liste) {
      const i = idx.get(article.id)
      for (const [zone, prix, id] of d.local?.[i] || []) {
        const m = d.magasins[id]
        if (!m || (dep && zone !== dep)) continue
        if (!totaux.has(id)) totaux.set(id,{id,nom:m.n,ville:m.ville,total:0,n:0})
        const ligne = totaux.get(id)
        ligne.total += (prix >> 8) * article.q
        ligne.n++
      }
    }
    return [...totaux.values()].sort((a,b)=>b.n-a.n||a.total-b.total)
  }
  const API = { parMagasin, KLUCZ, czytaj, dodaj, usun, zmien, ma, oblicz, zl, kodujLink, dekodujLink, polacz, tekst, parsujLinie, parsujTekst, cenaW }
  if (typeof module !== 'undefined') module.exports = API
  if (typeof document === 'undefined') return
  global.Lista = API

  // Jednorazowo: usuwa klucz ze starszej wersji listy, który nie jest już używany.


  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dodaj]')
    if (!b) return
    const id = b.dataset.id
    if (ma(id)) { usun(id); ogłos('Retiré de la liste') }
    else {
      const ok = dodaj(id, b.dataset.n)
      if (ok) zapamietajCene(id, cenaZPrzycisku(b))
      ogłos(ok ? 'Ajouté à la liste' : 'La liste est pleine')
    }
  })
  // Najniższa znana cena produitu (w groszach), żeby dolny pasek (barra.js) pokazał sumę bez pobierania całego indeksu.
  // Źródło: data-cena na przycisku albo «od 12,99 €» sur wiersza wyników wyszukiwarki; reszta uzupełnia się na stronie listy.
  function cenaZPrzycisku(b) {
    if (+b.dataset.cena > 0) return Math.round(+b.dataset.cena)
    const e = b.closest('.szk-item'), t = e && e.querySelector('.szk-pr b')
    const m = t && /(\d+),(\d\d)\s*€/.exec(t.textContent)
    return m ? +m[1] * 100 + +m[2] : 0
  }
  const czytajCeny = () => { try { const o = JSON.parse(localStorage.getItem(CENY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {} } catch { return {} } }
  function zapamietajCene(id, c) {
    if (!(c > 0)) return
    const o = czytajCeny(); o[id] = c
    try { localStorage.setItem(CENY, JSON.stringify(o)) } catch {}
    document.dispatchEvent(new Event('lista:zmiana'))
  }
  // ───────── Favoris (produits i sieć), tylko w tej przeglądarce ─────────
  const UL = 'ulubione-v1', SIEC = 'ulubiona-siec-v1', MAX_UL = 100
  function czytajUl() {
    try {
      const l = JSON.parse(localStorage.getItem(UL) || '[]')
      return Array.isArray(l) ? l.filter(x => x && typeof x.id === 'string' && typeof x.h === 'string' && /^produits\//.test(x.h)).slice(0, MAX_UL) : []
    } catch { return [] }
  }
  const zapiszUl = l => { try { localStorage.setItem(UL, JSON.stringify(l)) } catch {} pokazUl() }
  const czytajSiec = () => { try { return localStorage.getItem(SIEC) || '' } catch { return '' } }
  // Con el índice ya cargado se quitan de ulubione los productos que ya no existen (p. ej. los de cadenas que se han retirado del catálogo).
  // La lista de la compra no se toca: allí se avisa «nie ma już w bazie» y se omiten en las sumas.
  function limpiarFavoritos() {
    if (!idx || !idx.size) return
    const l = czytajUl(), vivos = l.filter(x => idx.has(x.id))
    if (vivos.length !== l.length) zapiszUl(vivos)
  }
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
      if (l.some(x => x.id === id)) { zapiszUl(l.filter(x => x.id !== id)); ogłos('Retiré des favoris') }
      else if (l.length >= MAX_UL) ogłos('Vous avez déjà ' + MAX_UL + ' produits favoris')
      else { l.unshift({ id, n: String(u.dataset.n || id).slice(0, 200), h: u.dataset.h }); zapiszUl(l); ogłos('Ajouté aux favoris') }
      return
    }
    const s = e.target.closest('[data-siec-ulub]')
    if (s) {
      const teraz = czytajSiec() === s.dataset.siecUlub ? '' : s.dataset.siecUlub
      try { teraz ? localStorage.setItem(SIEC, teraz) : localStorage.removeItem(SIEC) } catch {}
      pokazUl(); ogłos(teraz ? 'Enseigne favorite : ' + teraz : 'Enseigne favorite supprimée')
    }
  })
  sluchacze.push(pokazUl)

  window.addEventListener('storage', e => { if (e.key === KLUCZ) { odswiez(); for (const f of sluchacze) f() } else if (e.key === UL || e.key === SIEC) pokazUl() })
  odswiez()
  pokazUl()

  // ───────── Strona liste/ ─────────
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
      limpiarFavoritos()
      odswiezCeny()
    })
    ladowanie.catch(() => { ladowanie = null; blad = true })
    return ladowanie
  }

  function wiersze(l) {
    return '<ul class="lst-items">' + l.map(x => {
      const i = idx ? idx.get(x.id) : undefined
      const nm = i === undefined ? esc(x.n) : `<a href="${home}${global.Szukaj.sciezka(d, i)}">${esc(x.n)}</a>`
      const brak = idx && i === undefined && !x.id.startsWith('libre_')
      const nota = brak ? '<span class="lst-nota" role="note"><b>Ce produit est indisponible.</b> Il est exclu du calcul.</span>' : ''
      const n = esc(x.n)
      return `<li class="lst-item${brak ? ' lst-item-brak' : ''}" data-id="${esc(x.id)}"><span class="lst-nm">${nm}${nota}</span>` +
        `<span class="lst-qty" role="group" aria-label="Quantité : ${n}"><button type="button" data-a="-" aria-label="Réduire la quantité : ${n}"${x.q <= 1 ? ' disabled' : ''}>−</button><output>${x.q}</output><button type="button" data-a="+" aria-label="Augmenter la quantité : ${n}"${x.q >= MAX_Q ? ' disabled' : ''}>+</button></span>` +
        `<button type="button" class="lst-rm" data-a="x" aria-label="Retirer de la liste : ${n}">Retirer</button></li>`
    }).join('') + '</ul>'
  }

  function karta(w, naj) {
    const z = strefa()
    const nazwa = esc(d.c[w.c])
    const roznica = w.pelny && naj && w !== naj && !w.poza ? `<span class="lst-diff">+${zl(w.suma - naj.suma)}</span>` : ''
    const brak = w.brak.length ? `<details class="lst-brak"><summary>${brakuje(w.brak.length)}</summary><ul>${w.brak.map(x => `<li>${esc(x.n)}</li>`).join('')}</ul></details>` : ''
    return `<li class="lst-chain${w === naj ? ' lst-best' : ''}${w.poza ? ' lst-out' : ''}"${w.poza && z ? ` title="Aucun magasin dans ce département : ${esc(z.n)}"` : ''}>` +
      `<span class="lst-logo">${d.l[w.c] ? `<img src="${home}brands/${d.l[w.c]}" alt="" width="28" height="28">` : ''}</span>` +
      `<span class="lst-who"><b>${nazwa}</b>${w === naj ? '<em class="lst-flag">Le moins cher</em>' : ''}${w.poza ? '<em class="lst-flag lst-flag-out">Hors de votre zone</em>' : ''}` +
      `<small>${w.pelny ? 'Prix connus pour toute la liste' : 'Prix connus : ' + w.ma + ' sur ' + (w.ma + w.brak.length)}</small>${brak}</span>` +
      `<span class="lst-sum"><b>${zl(w.suma)}</b>${w.pelny ? roznica : '<small>total des produits disponibles uniquement</small>'}</span></li>`
  }

  function sklepy(l) {
    if (!l.length) return ''
    if (blad) return '<p class="lst-info">Impossible de charger les prix. Actualisez la page.</p>'
    if (!d) return '<p class="lst-info">Chargement des prix…</p>'
    const z = strefa()
    const r = oblicz(d, l, idx, z ? z.s : null)
    if (!r.znane.length) return '<p class="lst-info">Ces produits ne sont plus référencés. Ajoutez de nouveaux produits depuis la recherche.</p>'
    const grupy = [
      ['Liste complète', r.wyn.filter(w => !w.poza && w.pelny)],
      ['Liste incomplète', r.wyn.filter(w => !w.poza && !w.pelny)],
      ['Hors de votre zone' + (z && z.n ? ' (' + esc(z.n) + ')' : ''), r.wyn.filter(w => w.poza)]
    ].filter(g => g[1].length)
    const podsumowanie = r.naj
      ? `<p class="lst-lead">Le moins cher : <strong>${esc(d.c[r.naj.c])}</strong>, ${zl(r.naj.suma)} pour la liste complète.</p>`
      : '<p class="lst-lead">Aucune enseigne ne dispose de prix pour la liste complète.</p>'
    const dat = d.fecha ? new Date(d.fecha + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
    let zone = null
    try { zone = JSON.parse(localStorage.getItem('zone-v1')) } catch {}
    const magasins = parMagasin(d,l,idx,zone?.s)
    const local = `<h2 class="lst-h2">Par magasin${zone?.n?' · '+esc(zone.n):''}</h2>
      <p class="note">Les prix de chaque ligne proviennent d’un seul magasin. Les dates peuvent varier. <a href="${home}zone/">Changer de zone</a></p>
      ${magasins.length ? `<div class="kt-wrap"><table class="kt"><thead><tr><th>Magasin</th><th>Articles connus</th><th>Montant</th></tr></thead><tbody>${magasins.map(m=>`<tr><th scope="row"><a href="${home}magasins/${m.id}/">${esc(m.nom)} · ${esc(m.ville)}</a></th><td>${m.n} / ${l.length}</td><td>${zl(m.total)}${m.n<l.length?'<small>partiel</small>':''}</td></tr>`).join('')}</tbody></table></div>` : '<p>Aucun relevé dans cette zone pour ces articles.</p>'}`
    return local + `<h2 class="lst-h2">Comparaison des enseignes</h2>${podsumowanie}` +
      grupy.map(([t, a]) => `<h3 class="lst-h3">${t}</h3><ol class="lst-chains">${a.map(w => karta(w, r.naj)).join('')}</ol>`).join('') +
      `<p class="note">Estimation à partir des prix publiés en ligne par les enseignes, sans filtre de zone. Vérifiez le détail sur chaque fiche.${dat ? ' Dernier relevé du ' + dat + '.' : ''}</p>`
  }

  const lp = n => n + ' ' + global.Szukaj.liczba(n, 'produit', 'produits', 'produits')
  const nazwaLista = i => d.n[i] + (d.t[i] ? ' ' + d.t[i] : '')
  document.body.classList.add('lst-page') // para @media print: sin cabecera ni pie

  // Pasek na dole i suma: najniższe ceny produits sur listy, które czyta barra.js (bez pobierania indeksu na każdej stronie).
  function odswiezCeny() {
    if (!d) return
    const o = {}
    for (const x of czytaj()) {
      const i = idx.get(x.id)
      if (i === undefined) continue
      let m = Infinity
      for (const e of d.p[i]) m = Math.min(m, e >> 8)
      if (m < Infinity) o[x.id] = m
    }
    const s = JSON.stringify(o)
    try { if (localStorage.getItem(CENY) === s) return; localStorage.setItem(CENY, s) } catch {}
    document.dispatchEvent(new Event('lista:zmiana'))
  }

  // ───────── Przyciski nad listą: udostępnianie, tekst, druk, tryb zakupów ─────────
  let zak = (() => { try { const z = JSON.parse(localStorage.getItem(ZAK) || '{}'); return { on: !!(z && z.on), ok: Array.isArray(z && z.ok) ? z.ok.filter(s => typeof s === 'string') : [] } } catch { return { on: false, ok: [] } } })()
  const zapiszZak = () => { try { localStorage.setItem(ZAK, JSON.stringify(zak)) } catch {} }

  const toast = document.createElement('div')
  toast.className = 'lst-toast'; toast.setAttribute('role', 'status')
  const import_ = document.createElement('div')
  import_.className = 'lst-import'; import_.hidden = true; import_.setAttribute('role', 'group'); import_.setAttribute('aria-labelledby', 'lst-import-t')
  const tools = document.createElement('div')
  tools.className = 'lst-tools'; tools.hidden = true
  tools.innerHTML = '<div class="lst-tools-row"><button type="button" class="lst-tb" data-t="share">Partager</button><button type="button" class="lst-tb" data-t="copy">Copier le texte</button><button type="button" class="lst-tb" data-t="print">Imprimer</button>' +
    '<button type="button" class="lst-tb lst-sw" role="switch" aria-checked="false" data-t="shop"><span class="lst-sw-i" aria-hidden="true"></span>Mode courses</button>' +
    '<button type="button" class="lst-tb" data-t="uncheck" hidden>Tout décocher</button></div><p class="lst-msg" role="status"></p>'
  const msg = tools.querySelector('.lst-msg'), bShop = tools.querySelector('[data-t="shop"]'), bUn = tools.querySelector('[data-t="uncheck"]')
  const paste = document.createElement('details')
  paste.className = 'lst-paste'
  paste.innerHTML = '<summary>Coller une liste</summary><div class="lst-paste-in"><label for="lst-paste-ta">Un produit par ligne, par exemple « lait », « pain », « 2 x beurre ».</label>' +
    '<textarea id="lst-paste-ta" rows="5" maxlength="4000" autocomplete="off" spellcheck="false"></textarea><p><button type="button" class="lst-tb lst-tb-main" data-t="find">Rechercher les produits</button></p><div class="lst-prop-box" data-prop></div></div>'
  const ta = paste.querySelector('textarea'), prop = paste.querySelector('[data-prop]')
  kor.prepend(toast, import_, tools, paste)
  // Los avisos van antes en el DOM que la lista: tras borrar, el foco está en el h1 y el siguiente Tab llega a «Annuler».
  if (elH && elH.parentNode !== kor) elH.after(toast)
  toast.addEventListener('click', e => { if (e.target.closest('[data-t="undo"]')) cofnij() })

  let tMsg = 0
  function komunikat(t) {
    msg.textContent = t
    clearTimeout(tMsg); tMsg = setTimeout(() => { msg.textContent = '' }, 5000)
  }
  async function kopiuj(t, ok) {
    try { await navigator.clipboard.writeText(t); return komunikat(ok) } catch {}
    const a = document.createElement('textarea')
    a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.append(a); a.select()
    let dobrze = false
    try { dobrze = document.execCommand('copy') } catch {}
    a.remove()
    komunikat(dobrze ? ok : 'Copie impossible. Sélectionnez et copiez le texte manuellement.')
  }
  const linkListy = () => location.href.split('#')[0].split('?')[0] + '#' + kodujLink(czytaj())
  async function udostepnij() {
    const l = czytaj(), url = linkListy()
    // El menú nativo de compartir solo en pantallas táctiles; en ordenador se copia el enlace y se avisa.
    if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Liste de courses', text: 'Ma liste de courses : ' + lp(l.length), url }); return } catch (e) { if (e && e.name === 'AbortError') return }
    }
    kopiuj(url, 'Lien copié. Toute personne disposant du lien pourra consulter cette liste.')
  }
  async function kopiujTekst() {
    const l = czytaj()
    try { await wczytaj() } catch {}
    let w = null
    if (d && idx && !l.some(x=>d.direct?.[idx.get(x.id)]===1)) { const r = oblicz(d, l, idx, (strefa() || {}).s || null); w = r.naj || r.wyn.find(x => !x.poza) || null }
    kopiuj(tekst(l, d, idx, w), 'Liste copiée.')
  }

  // ───────── Annuler (po usunięciu produitu lub wyczyszczeniu listy), ok. 6 s ─────────
  let tToast = 0, doCofniecia = null
  function schowaj() { clearTimeout(tToast); doCofniecia = null; toast.innerHTML = '' }
  function zAnnuler(opis, usuniete) {
    clearTimeout(tToast)
    doCofniecia = usuniete
    toast.innerHTML = '<div class="lst-toast-in"><span class="lst-toast-t"></span><button type="button" class="lst-toast-b" data-t="undo">Annuler</button></div>'
    toast.querySelector('.lst-toast-t').textContent = opis
    const start = () => { clearTimeout(tToast); tToast = setTimeout(schowaj, 6000) }
    start()
    toast.onmouseenter = toast.onfocusin = () => clearTimeout(tToast)
    toast.onmouseleave = toast.onfocusout = start
  }
  function cofnij() {
    const u = doCofniecia
    if (!u) return
    schowaj()
    const l = czytaj()
    for (const { x, i } of u) if (!l.some(y => y.id === x.id) && l.length < MAX_POZ) l.splice(Math.min(i, l.length), 0, x)
    zapisz(l)
    status.textContent = 'Rétabli : ' + (u.length === 1 ? u[0].x.n : lp(u.length))
    fokus(u[0].x.id, 'x')
  }

  // ───────── Lista sur linku (#l=…) ─────────
  let przychodzaca = null
  const koniecImportu = () => { przychodzaca = null; import_.hidden = true; import_.innerHTML = ''; if (/^#l=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search) }
  async function importujZLinku() {
    const nowa = dekodujLink(location.hash)
    if (!nowa) return
    if (!nowa.length) { koniecImportu(); komunikat('Ce lien est vide ou invalide.'); return }
    try { await wczytaj() } catch {}
    let pominiete = 0
    const wlasciwa = nowa.filter(x => {
      if (x.id.startsWith('libre_') || !d || !idx) return true
      const i = idx.get(x.id)
      if (i === undefined) { pominiete++; return false }
      x.n = nazwaLista(i).slice(0, 200); return true
    })
    if (!wlasciwa.length) { koniecImportu(); komunikat('Aucun produit de cette liste ne figure au catalogue.'); return }
    const obecna = czytaj()
    if (!obecna.length) { zapisz(polacz([], wlasciwa, true)); koniecImportu(); komunikat('Liste importée : ' + lp(wlasciwa.length) + '.'); return }
    przychodzaca = wlasciwa
    import_.innerHTML = `<p id="lst-import-t"><strong>Liste partagée (${lp(wlasciwa.length)}).</strong> Votre liste actuelle contient (${lp(obecna.length)}). Que souhaitez-vous faire ?${pominiete ? ' Produits ignorés : ' + lp(pominiete) + ', absents du catalogue.' : ''}</p>` +
      '<div class="lst-tools-row"><button type="button" class="lst-tb lst-tb-main" data-imp="zastap">Remplacer ma liste</button><button type="button" class="lst-tb" data-imp="polacz">Fusionner avec ma liste</button><button type="button" class="lst-tb" data-imp="anuluj">Annuler</button></div>'
    import_.hidden = false
    import_.querySelector('button').focus()
  }
  window.addEventListener('hashchange', importujZLinku)

  // ───────── Wklejona lista tekstowa: najlepsze trafienie dla każdej linii, do zmiany lub odrzucenia ─────────
  let eng = null, propozycje = []
  async function znajdz() {
    const linie = parsujTekst(ta.value)
    if (!linie.length) { prop.innerHTML = '<p class="lst-info">Saisissez au moins un produit, un par ligne.</p>'; return }
    prop.innerHTML = '<p class="lst-info" role="status">Recherche en cours…</p>'
    try { await wczytaj() } catch { prop.innerHTML = '<p class="lst-info">Impossible de charger le catalogue. Réessayez.</p>'; return }
    if (!d.n.length) {
      ajouterLibres(linie)
      ta.value = ''; prop.innerHTML = ''; paste.open = false
      return
    }
    eng = eng || global.Szukaj.silnik(d)
    propozycje = linie.map(w => ({ ...w, kand: eng.szukaj(w.tekst, 0).slice(0, 8) }))
    const ile = propozycje.filter(p => p.kand.length).length
    prop.innerHTML = '<p class="lst-info" role="status">' + (ile ? `Résultats : ${ile} sur ${propozycje.length}. Vérifiez les correspondances avant de les ajouter.` : 'Aucun résultat. Essayez la marque ou le type de produit.') + '</p>' +
      (ile ? '<ul class="lst-prop">' + propozycje.map((p, k) => {
        if (!p.kand.length) return `<li class="lst-prop-brak"><span>Introuvable : « ${esc(p.tekst)} »</span></li>`
        return `<li><label class="lst-prop-l" for="lst-p${k}">« ${esc(p.tekst)} »</label><select id="lst-p${k}" data-k="${k}">` +
          p.kand.map((i, j) => `<option value="${i}"${j ? '' : ' selected'}>${esc(nazwaLista(i))} — dès ${zl(eng.cena(i, 0))}</option>`).join('') + '<option value="-1">Ignorer ce produit</option></select>' +
          `<label class="lst-prop-q">Quantité <input type="number" inputmode="numeric" min="1" max="${MAX_Q}" value="${p.q}" data-q="${k}"></label></li>`
      }).join('') + '</ul><p class="lst-tools-row"><button type="button" class="lst-tb lst-tb-main" data-t="addprop"></button><button type="button" class="lst-tb" data-t="cancelprop">Annuler</button></p>' : '')
    licz()
  }
  function wybrane() {
    const w = []
    for (const s of prop.querySelectorAll('select[data-k]')) {
      const i = +s.value
      if (i < 0) continue
      const q = lim(prop.querySelector(`[data-q="${s.dataset.k}"]`).value)
      w.push({ id: global.Szukaj.segment(d, i), n: nazwaLista(i).slice(0, 200), q })
    }
    return w
  }
  function licz() {
    const b = prop.querySelector('[data-t="addprop"]')
    if (!b) return
    const n = wybrane().length
    b.textContent = n ? 'Ajouter à la liste (' + n + ')' : 'Rien à ajouter'
    b.disabled = !n
  }
  prop.addEventListener('change', licz)
  function dodajWklejone() {
    const w = wybrane()
    if (!w.length) return
    const przed = czytaj(), po = polacz(przed, w, false)
    zapisz(po)
    prop.innerHTML = ''; ta.value = ''; propozycje = []
    komunikat('Ajouté à la liste : ' + lp(w.length) + '.')
    if (elH) elH.focus()
  }

  // ───────── Rysowanie ─────────
  function zakupy(l) {
    const ok = new Set(zak.ok), n = l.filter(x => ok.has(x.id)).length
    return `<p class="lst-prog" role="status">Articles cochés : ${n} sur ${l.length}</p><ul class="lst-shop">` + l.map(x =>
      `<li><button type="button" class="lst-pick" data-pick="${esc(x.id)}" aria-pressed="${ok.has(x.id)}"><span class="lst-box" aria-hidden="true"></span><span class="lst-pn">${esc(x.n)}</span>${x.q > 1 ? `<span class="lst-pq">× ${x.q}</span>` : ''}</button></li>`).join('') + '</ul>'
  }
  const manuel = document.createElement('form')
  manuel.className = 'lst-manuel'
  manuel.innerHTML = '<input name="article" maxlength="100" required aria-label="Article à ajouter" placeholder="Ex. 2 x pain"><button type="submit" class="lst-tb lst-tb-main">Ajouter</button>'
  paste.before(manuel)
  function ajouterLibres(lignes) {
    const l = czytaj()
    let refus = 0
    for (const { tekst: n, q } of lignes) {
      const id = libre(n), item = l.find(x => x.id === id)
      if (item) item.q = lim(item.q + q)
      else if (l.length < MAX_POZ) l.push({ id, n, q })
      else refus++
    }
    zapisz(l)
    if (refus) komunikat('Liste pleine. Articles ignorés : ' + refus)
  }
  manuel.onsubmit = e => {
    e.preventDefault()
    const input = manuel.elements.article, lignes = parsujTekst(input.value)
    if (!lignes.length) return
    ajouterLibres(lignes)
    input.value = ''; input.focus()
  }
  function rysuj() {
    const l = czytaj()
    tools.hidden = !l.length
    if (!l.length) {
      kor.classList.remove('lst-zakupy'); paste.hidden = false
      elItems.innerHTML = `<div class="lst-empty"><p><strong>Votre liste est vide. Ajoutez un premier produit, on calcule le reste.</strong></p><p>Saisissez un article ou collez votre liste, puis cochez vos achats en magasin.</p><a class="lst-cta" href="${home}recherche/">Rechercher des produits →</a></div>`
      elSklepy.innerHTML = ''
      return
    }
    const on = zak.on
    kor.classList.toggle('lst-zakupy', on); paste.hidden = on
    bShop.setAttribute('aria-checked', String(on)); bUn.hidden = !on
    bUn.disabled = !l.some(x => zak.ok.includes(x.id))
    if (on) { elItems.innerHTML = zakupy(l); elSklepy.innerHTML = ''; return }
    elItems.innerHTML = wiersze(l) + '<p><button type="button" class="lst-clear" data-a="clear">Vider la liste</button></p>'
    const connus = l.filter(x => !x.id.startsWith('libre_'))
    const web = connus.filter(x => d?.direct?.[idx?.get(x.id)] === 1) // 2 = precios en varias enseñas: entran en la comparación
    const terrain = connus.filter(x => !web.includes(x))
    const lignes = web.map(x => {
      const i=idx.get(x.id), e=d.p[i][0]
      return `<li><a href="${home}${global.Szukaj.sciezka(d,i)}">${esc(x.n)}</a> · ${esc(d.c[e&255])} · ${x.q} × ${zl(e>>8)} = <b>${zl((e>>8)*x.q)}</b></li>`
    }).join('')
    elSklepy.innerHTML = (connus.length < l.length ? '<p class="note">Les articles saisis à la main ne sont pas inclus dans le calcul des prix.</p>' : '') +
      (web.length?`<h2 class="lst-h2">Dans une seule enseigne</h2><ul>${lignes}</ul><p class="note">Ces articles ne sont connus que dans une enseigne. Ils ne sont pas inclus dans la comparaison.</p>`:'') +
      (terrain.length ? sklepy(terrain) : '')
  }

  function fokus(id, a) {
    for (const li of elItems.querySelectorAll('.lst-item')) if (li.dataset.id === id) { const b = li.querySelector(`[data-a="${a}"]:not([disabled])`) || li.querySelector('[data-a]:not([disabled])'); if (b) return b.focus() }
    for (const b of elItems.querySelectorAll('[data-pick]')) if (b.dataset.pick === id) return b.focus()
    if (elH) elH.focus()
  }

  kor.addEventListener('click', e => {
    const t = e.target.closest('[data-t]')
    if (t) {
      const a = t.dataset.t
      if (a === 'share') udostepnij()
      else if (a === 'copy') kopiujTekst()
      else if (a === 'print') window.print()
      else if (a === 'undo') cofnij()
      else if (a === 'find') znajdz()
      else if (a === 'addprop') dodajWklejone()
      else if (a === 'cancelprop') { prop.innerHTML = ''; propozycje = []; ta.focus() }
      else if (a === 'shop') { zak.on = !zak.on; zapiszZak(); rysuj(); bShop.focus(); komunikat(zak.on ? 'Mode courses activé. Touchez un produit pour le barrer.' : 'Mode courses désactivé.') }
      else if (a === 'uncheck') { zak.ok = []; zapiszZak(); rysuj(); bUn.hidden ? bShop.focus() : bUn.focus(); komunikat('Sélection effacée.') }
      return
    }
    const im = e.target.closest('[data-imp]')
    if (im) {
      const p = przychodzaca, a = im.dataset.imp
      if (a !== 'anuluj' && p) { zapisz(polacz(czytaj(), p, a === 'zastap')); komunikat(a === 'zastap' ? 'Liste remplacée.' : 'Listes fusionnées.') }
      koniecImportu(); if (elH) elH.focus(); return
    }
    const pk = e.target.closest('[data-pick]')
    if (pk) {
      const id = pk.dataset.pick, i = zak.ok.indexOf(id)
      if (i < 0) zak.ok.push(id); else zak.ok.splice(i, 1)
      zapiszZak(); rysuj(); fokus(id, 'x'); return
    }
    const b = e.target.closest('[data-a]')
    if (!b) return
    const li = b.closest('.lst-item'), a = b.dataset.a
    if (a === 'clear') {
      const wszystko = czytaj().map((x, i) => ({ x, i }))
      zapisz([]); if (elH) elH.focus(); zAnnuler('Produits retirés (' + wszystko.length + ')', wszystko); return
    }
    if (!li) return
    const id = li.dataset.id, l = czytaj(), i = l.findIndex(y => y.id === id), x = l[i]
    if (!x) return
    if (a === 'x') { usun(id); if (elH) elH.focus(); zAnnuler('Retiré : ' + x.n, [{ x, i }]); return }
    zmien(id, a === '+' ? 1 : -1)
    const nowa = czytaj().find(y => y.id === id)
    status.textContent = x.n + ', quantité : ' + (nowa ? nowa.q : 0)
    fokus(id, a)
  })
  sluchacze.push(rysuj, odswiezCeny)

  rysuj()
  if (czytaj().length) wczytaj().then(rysuj, rysuj)
  importujZLinku()
})(typeof window !== 'undefined' ? window : globalThis)
