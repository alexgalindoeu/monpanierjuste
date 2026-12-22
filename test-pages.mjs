import './build.mjs'
import {pages,NOINDEX} from './pages.mjs'
import {SECTION_COUNT} from './sections.mjs'
import {PORADNIKI_COUNT} from './poradniki-sitio.mjs'
import {GAZETKI_COUNT} from './gazetki.mjs'
import {LANZADO,esNoindexSiempre} from './seo.mjs'
import {KATALOG} from './katalog.mjs'
import assert from 'node:assert/strict'
import {readFile,access,readdir} from 'node:fs/promises'
// Cada producto del catálogo tiene un id propio (columna 6).
if(KATALOG)assert.equal(new Set(KATALOG.productos.map(p=>p[6])).size,KATALOG.productos.length)
for(const [c,repo] of [[1,'onachetequoi']]){
 const base='./dist'+'/'
 const paths=pages(),titles=new Set(),checked=new Set()
 // Informativas (6: comment-ca-marche, questions, a-propos, confidentialite, conditions-generales, cookies) + secciones (enseignes, prix, catálogo) + recherche, liste y zone (3). La portada va aparte.
 assert.equal(paths.size,6+Object.keys(KATALOG?.magasins||{}).length+SECTION_COUNT+3+PORADNIKI_COUNT+GAZETKI_COUNT)
 for(const route of ['',...paths.keys()]){
  const html=await readFile(base+route+'index.html','utf8')
  // Antes del lanzamiento todo es noindex; después, solo recherche/ y liste/ (ver seo.mjs).
  if(!LANZADO||esNoindexSiempre(route)||NOINDEX.has(route))assert.match(html,/name="robots" content="noindex/)
  else assert.doesNotMatch(html,/name="robots"/)
  assert.match(html,/<link rel="canonical" href="https:\/\/onachetequoi\.fr\//)
  assert.ok(html.includes('lang="fr"'))
  const title=html.match(/<title>(.*?)<\/title>/)[1]
  assert.ok(!titles.has(title),title)
  titles.add(title)
  for(const [,link] of html.matchAll(/(?:href|src)="([^"]*)"/g)){
   if(/^(https?|mailto):/.test(link))continue // enlaces externos (fuentes y licencias) y correo de contacto
   const target=new URL(link,'https://test.local/site/'+route).pathname
   assert.ok(target.startsWith('/site/'))
   if(checked.has(target)) continue
   checked.add(target)
   await access(base+target.slice(6)+(target.endsWith('/')?'index.html':''))
  }
 }
 // Las páginas con noindex propio no están en ningún sitemap.
 const sitemaps=(await Promise.all((await readdir(base+'sitemaps')).map(f=>readFile(base+'sitemaps/'+f,'utf8')))).join('')
 const enSitemap=new Set([...sitemaps.matchAll(/<loc>https:\/\/onachetequoi\.fr\/([^<]*)<\/loc>/g)].map(m=>m[1]))
 for(const p of NOINDEX)assert.ok(!enSitemap.has(p),'noindex en el sitemap: '+p)
 assert.ok(!(await readdir(base,{recursive:true})).some(p=>/\.json$|\.listas|observations/.test(p)))
 console.log(repo,titles.size)
}
