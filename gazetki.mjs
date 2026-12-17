// Sección «Prospectus» (folletos semanales): solo enlaces al prospectus oficial de cada cadena, sin copiar folletos.
// Las URL hay que comprobarlas a mano (200 OK) antes de añadirlas; las cadenas sin URL verificada no tienen página.
import catalog from './data.js'
import { lokal, PROMO_PROPIA } from './sections-data.mjs'
import { KATALOG, RUTA } from './katalog.mjs'
const { storePath, brandIcon } = catalog
// Enseigne → URL de su página oficial de prospectus. Ejemplo: Lidl: 'https://www.lidl.fr/…'
export const GAZETKI = {
 Carrefour:'https://www.carrefour.fr/catalogue',
 'Intermarché':'https://www.intermarche.com/accueil/catalogues',
 'Super U':'https://www.magasins-u.com/promotions/tous-les-catalogues',
 'U Express':'https://www.magasins-u.com/promotions/tous-les-catalogues',
 Lidl:'https://www.lidl.fr/c/catalogues-en-ligne/s10017753',
 Auchan:'https://www.auchan.fr/catalogue/',
 Aldi:'https://www.aldi.fr/catalogues.html',
 'E.Leclerc':'https://faq.e.leclerc/hc/fr/articles/360014892877-Comment-consulter-le-catalogue-et-les-promotions-E-Leclerc'
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const eur = v => (v / 100).toFixed(2).replace('.', ',') + '\u00a0€'
const ld = d => `<script type="application/ld+json">${JSON.stringify(d).replaceAll('<', '\\u003c')}</script>`
const faq = items => ({
  html: `<section class="faq">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`,
  ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) }
})
const chains = () => KATALOG ? KATALOG.cadenas.map((c, k) => ({ k, n: c.n, loc: lokal(c.n), url: GAZETKI[c.n], slug: storePath(c.n).split('/')[1] })).filter(x => x.url) : []
// Solo promociones de la propia cadena (PROMO_PROPIA); las de plataformas de reparto no cuentan.
const promosOf = (k, lim) => !PROMO_PROPIA.has(KATALOG.cadenas[k].n) ? [] : KATALOG.productos.filter(p => p[5][k] && p[5][k][2] > p[5][k][0])
  .map(p => ({ p, k, off: 1 - p[5][k][0] / p[5][k][2] })).sort((a, b) => b.off - a.off || a.p[0].localeCompare(b.p[0], 'fr')).slice(0, lim)
const row = (home, { p, k, off }, conEnseigne) => { const v = p[5][k]
  return `<tr><th scope="row"><a href="${home}${RUTA.get(p)}">${esc(p[0])}</a>${p[1] ? `<small>${esc(p[1])}</small>` : ''}</th>${conEnseigne ? `<td>${brandIcon(KATALOG.cadenas[k].n, home)}${esc(KATALOG.cadenas[k].n)}</td>` : ''}<td>${eur(v[0])}</td><td><s>${eur(v[2])}</s></td><td class="kt-best">−${Math.round(off * 100)}\u00a0%</td></tr>` }
const table = (home, rows, conEnseigne) => `<div class="kt-wrap"><table class="kt"><thead><tr><th scope="col">Produit</th>${conEnseigne ? '<th scope="col">Enseigne</th>' : ''}<th scope="col">Prix</th><th scope="col">Prix habituel</th><th scope="col">Réduction</th></tr></thead><tbody>${rows.map(r => row(home, r, conEnseigne)).join('')}</tbody></table></div>`

export function gazetkiPages() {
  const cs = chains()
  const pages = [], crumbs = [['Prospectus', 'prospectus/']]
  {
    const home = '../'
    const top = cs.flatMap(x => promosOf(x.k, 5)).sort((a, b) => b.off - a.off).slice(0, 15)
    const q = faq([['Où trouver les prospectus des magasins ?', 'Sur cette page, nous rassemblons les liens vers les pages officielles des prospectus des enseignes. En cliquant, vous arrivez sur le site du magasin.'],
      ['À quelle fréquence les prospectus changent-ils ?', 'La plupart des enseignes publient de nouveaux prospectus chaque semaine, mais chacune indique ses dates exactes sur son site.'],
      ['Copiez-vous les prospectus ?', 'Non. Nous faisons seulement un lien vers les pages officielles des enseignes. À côté, nous montrons les promotions de notre catalogue, c’est-à-dire les prix inférieurs au prix habituel.']])
    pages.push({ path: 'prospectus/', title: 'Prospectus promotionnels des magasins', section: 'prospectus', realne: true,
      description: (cs.length ? `Prospectus en cours : ${cs.slice(0, 4).map(x => x.n).join(', ')} et d’autres. Liens vers les prospectus officiels et promotions de la semaine.` : 'Liens vers les prospectus officiels des enseignes et promotions de la semaine de notre catalogue.').slice(0, 159), head: ld(q.ld),
      html: `<h1>Prospectus promotionnels des magasins</h1><p class="lede">Liens vers les prospectus officiels des enseignes et les plus fortes promotions de la semaine de notre catalogue. Les prix sont indicatifs.</p>
      ${cs.length ? `<div class="chain-cards">${cs.map(x => `<article class="chain-card"><h3><a href="${home}prospectus/${x.slug}/">${brandIcon(x.n, home)}Prospectus ${esc(x.n)}</a></h3><p class="chain-links"><a href="${esc(x.url)}" rel="noopener" target="_blank">Prospectus officiel →</a><a href="${home}prospectus/${x.slug}/">Promotions ${x.loc} →</a></p></article>`).join('')}</div>` : '<p>Les premiers prospectus arrivent bientôt.</p>'}
      ${top.length ? `<h2>Les plus fortes promotions de la semaine</h2>${table(home, top, true)}` : ''}
      <h2>Questions sur les prospectus</h2>${q.html}` })
  }
  for (const x of cs) {
    const home = '../../', N = esc(x.n), pr = promosOf(x.k, 30)
    const q = faq([[`Quand sort le nouveau prospectus ${N} ?`, `Les nouveaux prospectus paraissent en général chaque semaine. ${N} indique la date et la durée de validité exactes sur sa <a href="${esc(x.url)}" rel="noopener" target="_blank">page officielle des prospectus</a>.`],
      [`Où trouver le prospectus ${N} ?`, `Le prospectus officiel est sur le site de l’enseigne : <a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.url)}</a>. Nous faisons seulement un lien, nous ne copions pas les prospectus.`],
      ['Les prix du prospectus sont-ils les mêmes que chez vous ?', 'Pas toujours. Nous affichons les prix de notre catalogue pour lesquels le prix actuel est inférieur au prix habituel. Les prix sont indicatifs : vérifiez-les en magasin.']])
    pages.push({ path: `prospectus/${x.slug}/`, title: `Prospectus ${x.n}`, section: 'prospectus', realne: true, crumbs,
      description: `Prospectus ${x.n} : lien vers le prospectus officiel et promotions ${x.loc} de notre catalogue. Quand sort le prochain ?`.slice(0, 159), head: ld(q.ld),
      html: `<h1>${brandIcon(x.n, home)}Prospectus ${N}</h1><p class="lede">Le prospectus officiel et les promotions ${x.loc} de notre catalogue.</p>
      <p><a class="kt-cta" href="${esc(x.url)}" rel="noopener" target="_blank">Ouvrir le prospectus ${N} sur le site de l’enseigne →</a></p>
      <h2>Promotions ${x.loc} cette semaine</h2>${pr.length ? table(home, pr, false) : (PROMO_PROPIA.has(x.n) ? '<p>Aucun produit de nos données n’affiche actuellement un prix inférieur au prix habituel.</p>' : `<p>Les promotions en cours ${x.loc} sont dans le <a href="${esc(x.url)}" rel="noopener" target="_blank">prospectus officiel</a>. Les prix habituels de cette enseigne se comparent dans notre catalogue.</p>`)}
      <p class="pill-links"><a href="${home}${storePath(x.n)}">Prix ${x.loc} →</a><a href="${home}prospectus/">Tous les prospectus →</a></p>
      <h2>Questions sur le prospectus ${N}</h2>${q.html}` })
  }
  return pages
}
export const GAZETKI_COUNT = chains().length + 1
