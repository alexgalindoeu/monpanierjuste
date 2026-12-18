// Sección «Prospectus» (folletos semanales): solo enlaces al prospectus oficial de cada cadena, sin copiar folletos.
// Las URL hay que comprobarlas a mano (200 OK) antes de añadirlas; las cadenas sin URL verificada no tienen página.
import catalog from './data.js'
import { lokal } from './sections-data.mjs'
import { KATALOG, RUTA } from './katalog.mjs'
const { storePath, brandIcon } = catalog
// Enseigne → URL de su página oficial de prospectus. Ejemplo: Lidl: 'https://www.lidl.fr/…'
export const GAZETKI = {
 Monoprix:'https://catalogue.monoprix.fr/pdf-catalogs',
 Franprix:'https://faq.franprix.fr/fr-FR/Post/3795',
 Netto:'https://www.netto.fr/prospectus',
 Picard:'https://catalogues.picard.fr/home/',
 'Grand Frais':'https://www.grandfrais.com/tours/offres',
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
const libelle = n => ({'E.Leclerc':'Accès aux catalogues','Grand Frais':'Offres à Tours',Franprix:'Comment trouver les offres du magasin',Netto:'Prospectus selon disponibilité'})[n] || 'Prospectus'
// Precios sin tarjeta ni lote, comprobados en la página de la tienda el 18/12/2026.
// Mantener fuera del índice de precios ordinarios y de las listas.
const locaux=[
 ['Patate douce à chair orange',1000,119,'16/12/2026','18/12/2026'],
 ['Maison Piccinini Ravioli à la burrata et à l’ail des ours',250,199,'18/12/2026','21/12/2026'],
 ['Filets d’églefin façon fish & chips',200,349,'08/12/2026','20/12/2026'],
 ['Thon albacore effiloché aux épices barbecue',200,299,'15/12/2026','21/12/2026']
]
function offresLocales(enseigne){
 if(enseigne && enseigne!=='Grand Frais')return ''
 return `<section><h2>Grand Frais · Tours</h2>
 <p>Prix relevés le 18/12/2026 sur le <a href="${GAZETKI['Grand Frais']}">site du magasin de Tours</a>. Chaque offre est limitée aux dates indiquées et exclue du calcul du panier.</p>
 <div class="kt-wrap"><table class="kt"><thead><tr><th>Article</th><th>Période</th><th>Prix</th></tr></thead><tbody>${locaux.map(([nom,g,cents,debut,fin])=>
 `<tr><th scope="row">${esc(nom)}<small>${g===1000?'1 kg':g+' g'}</small></th><td>Du ${debut} au ${fin}</td><td>${eur(cents)}<small>${eur(Math.round(1000*cents/g))}/kg</small></td></tr>`).join('')}</tbody></table></div></section>`
}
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
 ${offresLocales()}${historique(home)}`}]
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
   ${offresLocales(x.n)}${historique(home,x.n)}<h2>Questions</h2>${questions.html}`})
 }
 return pages
}
export const GAZETKI_COUNT=chains().length+1
