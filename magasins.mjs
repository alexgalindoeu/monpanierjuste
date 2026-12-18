import { KATALOG, RUTA, JEDN } from './katalog.mjs'
import catalog from './data.js'
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const euro = n => (n/100).toFixed(2).replace('.',',')+' €'
const date = d => d.split('-').reverse().join('/')
export function magasinsPages() {
  const parMagasin = new Map()
  for (const p of KATALOG?.productos || []) {
    for (const [,v] of p[9] || []) {
      if (!parMagasin.has(v[6])) parMagasin.set(v[6], [])
      parMagasin.get(v[6]).push({p,v})
    }
  }
  return [...parMagasin].map(([id,articles])=>{
    const m=KATALOG.magasins[id]
    if (articles.length!==m.total || !Number.isInteger(id)) throw Error('Magasin incohérent '+id)
    const nom=esc(m.format||m.n)+' · '+esc(m.ville), home='../../'
    const lignes=articles.sort((a,b)=>a.p[0].localeCompare(b.p[0],'fr')).map(({p,v})=>{
      const chemin=RUTA.get(p),cle=esc(chemin.split('/').at(-2)),titre=esc([p[0],p[1]].filter(Boolean).join(' · '))
      return `<tr><th scope="row"><a href="${home}${chemin}">${esc(p[0])}</a><small>${esc(p[1])}</small></th><td><strong>${euro(v[0])}</strong>${v[1]?`<small>${euro(v[1])}/${JEDN[p[4]]}</small>`:''}</td><td>${date(v[4])}</td><td><button class="lst-add" type="button" data-dodaj data-id="${cle}" data-n="${titre}" data-cena="${v[0]}" aria-pressed="false" aria-label="Ajouter à la liste : ${titre}">Liste</button></td></tr>`
    }).join('')
    return {
      path:'magasins/'+id+'/', title:nom+' · Prix relevés (n° '+id+')', section:'zone',realne:true,
      crumbs:[['Votre zone','zone/']],head:'<script defer src="../../liste.js"></script>',
      description:`Prix observés chez ${m.n} à ${m.ville}. Dernier relevé le ${date(m.date)}.`,
      html:`<h1>${nom}</h1><p class="lede">${articles.length} prix observé${articles.length>1?'s':''} · Dernier relevé le ${date(m.date)}.</p>
      <p class="note">Échantillon de prix signalés par les contributeurs, sans garantie de stock. La liste enregistre le produit pour le comparer dans les différents magasins.</p>
      <nav class="section-links"><a href="../../zone/#magasin-${id}">Carte</a><a href="../../${catalog.storePath(m.n)}">Toute l’enseigne</a><a href="https://prices.openfoodfacts.org/locations/${id}">Source Open Prices · n° ${id}</a></nav>
      <div class="kt-wrap"><table class="kt"><thead><tr><th>Produit</th><th>Prix</th><th>Date</th><th>Liste</th></tr></thead><tbody>${lignes}</tbody></table></div>`
    }
  })
}
