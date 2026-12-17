// Pasek listy na dole (solo móvil ≤ 768 px, vía CSS): liczba produits, orientacyjna suma i link do liste/.
// Czyta tylko localStorage: lista w 'liste-v1', najniższe ceny w 'lista-ceny-v1' (zapisuje je lista.js, gdy zna ceny).
// Bez ceny któregoś produitu suma się nie pokazuje, żeby nie podawać zaniżonej kwoty.
(function () {
  'use strict'
  var s = document.currentScript
  if (!s || document.getElementById('lst')) return // na stronie listy pasek byłby zbędny
  var href = new URL('liste/', s.src).href
  var bar = document.createElement('a')
  bar.className = 'lst-bar'; bar.href = href; bar.hidden = true
  bar.innerHTML = '<span class="lst-bar-n"></span><span class="lst-bar-s"></span><span class="lst-bar-go" aria-hidden="true">Liste →</span>'
  document.body.appendChild(bar)
  var n = bar.firstChild, suma = n.nextSibling

  var czytaj = function (k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v } catch (e) { return def } }
  var zl = function (g) { return (g / 100).toFixed(2).replace('.', ',') + ' €' }
  var lp = function (k) { return k + ' ' + (k === 1 ? 'produit' : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? 'produits' : 'produits') }

  function odswiez() {
    var l = czytaj('liste-v1', [])
    l = Array.isArray(l) ? l.filter(function (x) { return x && typeof x.id === 'string' && +x.q > 0 }) : []
    var widoczny = l.length > 0
    bar.hidden = !widoczny
    document.body.classList.toggle('lst-barra', widoczny)
    if (!widoczny) return
    var ceny = czytaj('lista-ceny-v1', {}), razem = 0, wszystkie = true
    l.forEach(function (x) { if (ceny && +ceny[x.id] > 0) razem += ceny[x.id] * Math.min(99, +x.q); else wszystkie = false })
    n.textContent = lp(l.length)
    suma.textContent = wszystkie ? 'dès ' + zl(razem) : ''
    bar.setAttribute('aria-label', 'Liste de courses : ' + lp(l.length) + (wszystkie ? ', dès ' + zl(razem) : '') + '. Ouvrir la liste')
  }
  odswiez()
  document.addEventListener('lista:zmiana', odswiez)
  window.addEventListener('storage', function (e) { if (!e.key || e.key === 'liste-v1' || e.key === 'lista-ceny-v1') odswiez() })
  window.addEventListener('pageshow', function (e) { if (e.persisted) odswiez() })
})()
