// Página liste/: la lista de la compra real. El contenido lo pinta liste.js en el navegador
// (lista en localStorage + precios del índice recherche/index.txt). La registra pages.mjs.
import { KATALOG as D } from './katalog.mjs'
import { indiceBuscador } from './buscador.mjs'

export function paginaLista() {
  if (!D) return null
  const { version } = indiceBuscador()
  const home = '../'
  const html = `<h1 id="lst-h" tabindex="-1">Liste de courses</h1>
  <p class="lede">Ajoutez des produits depuis leur fiche ou depuis la recherche. Nous vous montrons dans quelle enseigne la liste complète revient le moins cher.</p>
  <div class="lst" id="lst" data-indeks="${home}recherche/index.txt?v=${version}" data-home="${home}">
   <p class="lst-status lst-sr" id="lst-status" role="status" aria-live="polite"></p>
   <div id="lst-items"><p class="lst-info">Chargement de la liste…</p></div>
   <div id="lst-sklepy"></div>
  </div>
  <div id="lst-ulub" data-home="${home}"></div>
  <noscript><p class="note">La liste de courses nécessite JavaScript. Vous trouverez aussi les produits dans le <a href="${home}produits/">catalogue</a>.</p></noscript>`
  return {
    path: 'liste/', title: 'Liste de courses', section: 'liste', realne: true,
    description: 'Votre liste de courses : voyez dans quelle enseigne la liste complète revient le moins cher.',
    head: '<script defer src="../recherche.js"></script><script defer src="../liste.js"></script>',
    html
  }
}
