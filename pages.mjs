import {magasinsPages} from './magasins.mjs'
import {siteFooter,legalPages} from './site.mjs'
import {sectionPages} from './sections.mjs'
import {paginaBuscador} from './buscador.mjs'
import {paginaStrefa} from './strefa.mjs'
import {paginaLista} from './lista.mjs'
import {contenidoPortada} from './portada.mjs'
import {poradnikiPages} from './poradniki-sitio.mjs'
import {KATALOG} from './katalog.mjs'
import {gazetkiPages} from './gazetki.mjs'
import {metaHead,RAIZ_SERVIDA,NOMBRE} from './seo.mjs'
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
// Categorías reales del catálogo que se enlazan desde el pie (las de uso diario), por slug. Ejemplo: ['fruits-legumes','epicerie']
const PIE=[]
const catsPie=PIE.map(s=>(KATALOG?.cats||[]).find(c=>c.s===s)).filter(Boolean)
const footer=home=>siteFooter(home,{categories:catsPie.map(c=>c.n),categoryPaths:catsPie.map(c=>'produits/'+c.s+'/')})
const name=NOMBRE
let frameHome=null
// Barra inferior del móvil (solo ≤768 px, vía CSS): Rechercher, Liste y Promos. Sin JavaScript: son enlaces normales.
const ICONOS_BARRA={recherche:'<circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/>',liste:'<path d="M4 7h16l-1.5 12a2 2 0 0 1-2 1.8H7.5a2 2 0 0 1-2-1.8z"/><path d="M8 7a4 4 0 0 1 8 0"/>',promos:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'}
function barraInferior(home,section,path){
 const items=[['recherche/','Rechercher','recherche'],['liste/','Liste','liste'],['prospectus/','Promos','promos']]
 const actual=k=>path===k+'/'||(k==='promos'&&section==='prospectus')
 return '<nav class="tabbar" aria-label="Raccourcis">'+items.map(([h,t,k])=>'<a href="'+home+h+'"'+(actual(k)||path===h?' aria-current="page"':'')+'><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+ICONOS_BARRA[k]+'</svg><span>'+t+(k==='liste'?' <b data-lista>0</b>':'')+'</span></a>').join('')+'</nav>'
}
// Envuelve el contenido de cada página con la cabecera y el pie comunes.
function frame(depth,title,content,extra={}){
 const home=extra.home??'../'.repeat(depth)
 const description=extra.description||title
 const nav=[['','Comparateur','start'],['enseignes/','Enseignes','enseignes'],['prix/','Prix','prix'],['prospectus/','Prospectus','prospectus'],['produits/','Produits','produits'],['guides/','Guides','guides'],['comment-ca-marche/','Comment ça marche','methode']]
 return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${(extra.portada||extra.sinMarca)?title:title+' | '+name}</title><meta name="description" content="${safe(description)}">${metaHead({path:extra.path,title:(extra.portada||extra.sinMarca)?title:title+' | '+name,description,home,noindex:extra.noindex,ogType:extra.ogType,image:extra.image})}<link rel="stylesheet" href="${home}style.css"><link rel="stylesheet" href="${home}etiqueta.css"><link rel="icon" href="${home}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${home}iconos/apple-touch-icon.png"><link rel="alternate" type="application/rss+xml" title="${name} : guides et actualités" href="${home}guides/feed.xml">${extra.head||''}</head>
  <body class="sheet${extra.portada?' portada':''}"><header><div class="wrap"><a id="brand" href="${home}"><svg class="lg" width="36" height="36" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g class="lg-kosz"><path d="M17 31V27a15 15 0 0 1 30 0v4" fill="none" stroke="#103e35" stroke-width="5.5"/><path fill="#103e35" fill-rule="evenodd" d="M8 27h48a2.5 2.5 0 0 1 2.4 3.2L52.6 53a5 5 0 0 1-4.8 4H16.2a5 5 0 0 1-4.8-4L5.6 30.2A2.5 2.5 0 0 1 8 27Zm10 9.5v11a2 2 0 0 0 4 0v-11a2 2 0 0 0-4 0Zm9.5 0v11a2 2 0 0 0 4 0v-11a2 2 0 0 0-4 0Z"/></g><g class="lg-metka"><path fill="#faf8ef" transform="rotate(-14 44 43)" stroke="#faf8ef" stroke-width="7" stroke-linejoin="round" d="M37 37.5 44 31l7 6.5V53H37Z"/><path fill="#ffca3b" transform="rotate(-14 44 43)" fill-rule="evenodd" stroke="#ffca3b" stroke-width="2" stroke-linejoin="round" d="M37 37.5 44 31l7 6.5V53H37Zm7 1.5a2.4 2.4 0 1 0 0-.01Z"/></g></svg>${name}</a><nav id="nav" aria-label="Rubriques du site">${nav.map(([href,text,key])=>`<a class="nav-link${key===extra.section?' active':''}" href="${home}${href}"${key===extra.section?' aria-current="page"':''}>${text}</a>`).join('')}</nav><div id="tools"><a id="find" href="${home}recherche/" aria-label="Rechercher un produit" title="Rechercher un produit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg></a><a id="zone" href="${home}zone/"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>Zone</span></a><a id="bag" href="${home}liste/">Liste <b data-lista>0</b></a><button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><span></span></button></div></div></header>
  <script>try{const l=JSON.parse(localStorage.getItem('liste-v1')||'[]');const t=l.reduce((a,b)=>a+(+b.q||0),0);document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-lista]').forEach(e=>e.textContent=t));document.querySelector('[data-lista]').textContent=t}catch{}try{const z=JSON.parse(localStorage.getItem('zone-v1')||'null');if(z){document.querySelector('#zone span').textContent=z.n;const S=new Set(z.sieci);document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-siec]').forEach(e=>{if(Array.isArray(z.sieci)&&!S.has(e.dataset.siec)){e.classList.add('poza-strefa');e.title='Aucun magasin de cette enseigne dans le département : '+z.n}}))}}catch{}document.addEventListener('click',e=>{const m=e.target.closest('#menu');if(m){const o=m.getAttribute('aria-expanded')!=='true';m.setAttribute('aria-expanded',o);document.body.classList.toggle('menu-open',o)}})</script>
  <main class="wrap">${extra.portada?'':`<div class="crumb"><a href="${home}">Accueil</a> / ${extra.crumbs?extra.crumbs.map(([l,h])=>'<a href="'+home+h+'">'+l+'</a> / ').join('')+title:title}</div>`}
  ${content}</main>${footer(home)}${barraInferior(home,extra.section,extra.path)}<script defer src="${home}barre.js"></script><script defer src="${home}etiqueta.js"></script></body></html>`
}
// Rutas con noindex propio (fichas pobres, páginas en preparación): build.mjs las deja fuera del sitemap.
export const NOINDEX=new Set()
export function pages(){
 NOINDEX.clear()
 const out=new Map(),put=out.set.bind(out)
 out.set=(path,html)=>{if(out.has(path))throw Error('Ruta duplicada: '+path);return put(path,html)}
 const add=pg=>{if(pg.noindex)NOINDEX.add(pg.path);return out.set(pg.path,frame(pg.path.split('/').length-1,pg.title,pg.html,pg))}
 for(const [path,title,description,html,ld] of legalPages())out.set(path,frame(1,title,'<div class="prose">'+html+'</div>',{path,description,section:path==='comment-ca-marche/'?'methode':undefined,head:ld?`<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<','\\u003c')}</script>`:''}))
 for(const pg of sectionPages())add(pg)
 for(const pg of magasinsPages())add(pg)
 for(const pg of poradnikiPages())add(pg)
 for(const pg of gazetkiPages())add(pg)
 for(const pg of [paginaBuscador(),paginaLista(),paginaStrefa()])if(pg)add(pg)
 frameHome=(title,content,extra)=>frame(0,title,content,extra)
 return out
}
// Portada real (portada.mjs) con la cabecera y el pie comunes.
export function paginaPortada(){
 if(!frameHome)pages()
 const p=contenidoPortada()
 return frameHome(p.title,p.html,{...p,path:''})
}
// Página 404 (GitHub Pages sirve dist/404.html en cualquier ruta inexistente): enlaces absolutos desde la raíz servida.
export function pagina404(){
 const h=RAIZ_SERVIDA
 const html=`<div class="prose etq-vacio"><h1>Page introuvable</h1><p>La page que vous cherchez n’existe pas ou a été déplacée. Essayez plutôt :</p><ul><li><a href="${h}">Accueil : comparez les prix des supermarchés</a></li><li><a href="${h}recherche/">Rechercher un produit par nom ou par marque</a></li><li><a href="${h}produits/">Parcourir le catalogue des produits</a></li><li><a href="${h}prix/">Prix des produits de base</a></li><li><a href="${h}enseignes/">Enseignes</a></li><li><a href="${h}guides/">Guides et actualités</a></li></ul></div>`
 return frame(0,'Page introuvable',html,{home:h,path:null,noindex:true,description:'Page introuvable. Revenez à l’accueil, recherchez un produit ou parcourez le catalogue des prix.'})
}
