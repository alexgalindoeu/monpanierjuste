// Sección «Prospectus» (folletos semanales): solo enlaces al prospectus oficial de cada cadena, sin copiar folletos.
// Las URL hay que comprobarlas a mano (200 OK) antes de añadirlas; las cadenas sin URL verificada no tienen página.
import catalog from './data.js'
import { lokal } from './sections-data.mjs'
import { KATALOG, RUTA } from './katalog.mjs'
const { storePath, brandIcon } = catalog
// Enseigne → URL de su página oficial de prospectus. Ejemplo: Lidl: 'https://www.lidl.fr/…'
export const GAZETKI = {
 Picard:'https://catalogues.picard.fr/home/',
 Biocoop:'https://www.biocoop.fr/landings/promotions.html',
 Naturalia:'https://www.naturalia.fr/promotions',
 'La Vie Claire':'https://www.lavieclaire.com/nos-catalogues/',
 Carrefour:'https://www.carrefour.fr/catalogue',
 'Intermarché':'https://www.intermarche.com/accueil/catalogues',
 'Système U':'https://www.magasins-u.com/promotions/tous-les-catalogues',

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

const articles = new Map((KATALOG?.productos || []).filter(p=>p[7]).map(p=>[p[7],p]))
const libelle = n => n==='E.Leclerc' ? 'Accès aux catalogues' : ['Naturalia','Biocoop'].includes(n) ? 'Offres en magasin' : 'Prospectus'
export function historique(home,enseigne) {
 const rows=(KATALOG?.promotions||[]).filter(x=>!enseigne||x.enseigne===enseigne)
 if(!rows.length)return ''
 return `<h3>Réductions déjà observées</h3>
 <p class="note">Ces relevés Open Prices sont datés. Ils ne garantissent pas qu’une promotion est toujours valable. Ils sont exclus des comparaisons de paniers.</p>
 <div class="kt-wrap"><table class="kt"><thead><tr><th>Article</th><th>Magasin</th><th>Date</th><th>Prix habituel</th><th>Prix observé</th></tr></thead><tbody>${rows.map(x=>{
  const p=articles.get(x.code)
  return `<tr><th scope="row">${p?`<a href="${home}${RUTA.get(p)}">${esc(x.nom)}</a>`:esc(x.nom)}<small>EAN ${esc(x.code)}</small></th><td><a href="https://prices.openfoodfacts.org/locations/${Number(x.magasin)}">${esc(x.enseigne)} · ${esc(x.ville)}</a></td><td>${esc(x.date.split('-').reverse().join('/'))}</td><td>${eur(x.habituel)}</td><td class="kt-best">${eur(x.prix)}</td></tr>`
 }).join('')}</tbody></table></div>`
}
export function gazetkiPages(){
 const cs=chains(), home='../'
 const pages=[{path:'prospectus/',title:'Prospectus et offres des supermarchés',section:'prospectus',realne:true,
 description:'Consultez les catalogues officiels de vos magasins et les réductions déjà relevées, avec la date et la ville.',
 html:`<h1>Prospectus et offres des supermarchés</h1><p class="lede">Choisissez une enseigne. Sur son site, vérifiez le magasin et la période de validité avant de préparer votre liste.</p>
 <div class="chain-cards">${cs.map(x=>`<article class="chain-card"><h3><a href="../prospectus/${x.slug}/">${brandIcon(x.n,home)}${esc(x.n)}</a></h3><p class="chain-links"><a href="${esc(x.url)}" rel="noopener" target="_blank">${libelle(x.n)} ↗</a><a href="../${storePath(x.n)}">Prix relevés →</a></p></article>`).join('')}</div>
 ${historique(home)}`}]
 for(const x of cs){
  const home='../../',nom=esc(x.n),titre=libelle(x.n)+' · '+nom
  const questions=faq([
   ['Comment vérifier une promotion ?', 'Sélectionnez votre magasin sur le site de l’enseigne. Vérifiez les dates, les quantités minimales et les conditions liées à la carte de fidélité.'],
   ['La réduction est-elle incluse dans ma liste ?', 'Les estimations de la liste de courses utilisent les prix hors promotions signalées. Les prix en caisse peuvent donc être différents.']
  ])
  pages.push({path:'prospectus/'+x.slug+'/',title:titre,section:'prospectus',realne:true,crumbs:[['Prospectus','prospectus/']],
   description:`Consultez les offres ${x.loc} sur le site officiel et retrouvez les prix observés dans les magasins.`,head:ld(questions.ld),
   html:`<h1>${brandIcon(x.n,home)}${titre}</h1>
   <p class="lede">Les dates et les offres peuvent varier selon le point de vente.</p>
   <p><a class="kt-cta" href="${esc(x.url)}" rel="noopener" target="_blank">${libelle(x.n)} sur le site de ${nom} ↗</a></p>
   <p class="pill-links"><a href="${home}${storePath(x.n)}">Prix ${x.loc} →</a><a href="../">Toutes les enseignes →</a></p>
   ${historique(home,x.n)}<h2>Questions</h2>${questions.html}`})
 }
 return pages
}
export const GAZETKI_COUNT=chains().length+1
