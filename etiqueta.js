// Etiqueta: balanceo de la etiqueta (contador de la lista y precio de la ficha) cuando se añade un producto.
// Sin dependencias. Con «reducir movimiento» no hace nada (el CSS también lo anula).
(function () {
  'use strict'
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return
  function mueve(el) {
    if (!el) return
    el.classList.remove('se-mueve'); void el.offsetWidth; el.classList.add('se-mueve')
    el.addEventListener('animationend', function f() { el.classList.remove('se-mueve'); el.removeEventListener('animationend', f) })
  }
  // 1. contador: se mueve cuando sube el número
  document.querySelectorAll('[data-lista]').forEach(function (el) {
    var antes = parseInt(el.textContent, 10) || 0
    new MutationObserver(function () {
      var ahora = parseInt(el.textContent, 10) || 0
      if (ahora > antes) mueve(el)
      antes = ahora
    }).observe(el, { childList: true, characterData: true, subtree: true })
  })
  // 3. ficha: al añadir a la lista, se balancea el mejor precio de la página
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-dodaj],[data-ajouter]')
    if (b) mueve(document.querySelector('.kt-verdict .etq'))
  })
})()
