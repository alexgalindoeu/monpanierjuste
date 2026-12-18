// Página «Votre zone» (zone/): qué enseignes tienen tiendas en cada departamento, según OpenStreetMap
// (zonas/zonas.json: {fecha, departements:[{s, n, sieci:{enseigne: nº de tiendas}}], codes:{'75': 's'}}).
// La elección se guarda en localStorage («zone-v1») y la cabecera de todas las páginas la muestra;
// las filas con data-siec de una cadena ausente se marcan.
import { readFileSync, existsSync } from 'node:fs'
import catalog from './data.js'
import { KATALOG } from './katalog.mjs'

const RUTA = new URL('./zonas/zonas.json', import.meta.url)
const Z = existsSync(RUTA) ? JSON.parse(readFileSync(RUTA, 'utf8')) : null
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// Tiendas solo en línea: no tienen tiendas físicas, se muestran siempre. Ejemplo: new Set(['Nombre del drive en línea'])
const ONLINE = new Set([])
const MIN = 3 // menos de 3 tiendas en el departamento = «aucun» (puede ser un error del mapa)

export function paginaStrefa() {
  if (!Z || !KATALOG) return null
  const home = '../'
  const sieci = KATALOG.cadenas.map(c => c.n)
  const fisicas = sieci.filter(s => !ONLINE.has(s))
  const dane = {
    dep: Z.departements.map(w => ({ s: w.s, n: w.n, sieci: !Z.fecha ? null : sieci.filter(s => ONLINE.has(s) || (w.sieci[s] || 0) >= MIN) })),
    codes: Z.codes
  }
  const logo = s => catalog.brandFiles[s] ? `<img src="${home}brands/${catalog.brandFiles[s]}" alt="" width="18" height="18" class="kt-logo">` : ''
  const online = [...ONLINE].filter(s => sieci.includes(s))
  const magasins=Object.entries(KATALOG.magasins||{}).sort((a,b)=>a[1].ville.localeCompare(b[1].ville,'fr'))
  const tableau=magasins.map(([id,m])=>`<tr id="magasin-${id}" data-dep="${esc(m.dep)}"><th scope="row"><a href="${home}${catalog.storePath(m.n)}">${esc(m.format||m.n)}</a></th><td><a href="../magasins/${Number(id)}/">${esc(m.ville)}</a></td><td>${m.total}</td><td>${m.date.split('-').reverse().join('/')}</td></tr>`).join('')
  const carte=magasins.filter(([,m])=>m.lat>41&&m.lat<51.4&&m.lon>-5.3&&m.lon<10).map(([id,m])=>`<a href="../magasins/${Number(id)}/" data-dep="${esc(m.dep)}"><title>${esc(m.format||m.n)} · ${esc(m.ville)}</title><circle cx="${Math.round((m.lon+5.3)*37)}" cy="${Math.round((51.3-m.lat)*54)}" r="6" fill="#103e35" stroke="#fff"/></a>`).join('')
  const tabela=magasins.length?`<div class="dep-grid"><svg viewBox="0 0 560 550" role="group" aria-label="Magasins observés en France métropolitaine"><image href="../iconos/france.svg" width="560" height="550"/>${carte}</svg><div class="kt-wrap"><table class="kt"><thead><tr><th>Enseigne</th><th>Ville</th><th>Prix relevés</th><th>Dernier relevé</th></tr></thead><tbody>${tableau}</tbody></table></div></div>`:''
  const html = `<h1>Votre zone</h1>
  <p class="lede">Choisissez votre département ou saisissez votre code postal. Votre choix reste sur cet appareil. La carte recense uniquement les points de vente avec un prix dans notre échantillon. Les magasins sans relevé restent absents de la carte.</p>
  <form class="strefa-form" id="strefa-form">
    <label>Département<select id="strefa-woj"><option value="">— toute la France —</option>${Z.departements.map(w => `<option value="${w.s}">${esc(w.n)}</option>`).join('')}</select></label>
    <label>ou code postal<input id="strefa-kod" inputmode="numeric" autocomplete="postal-code" placeholder="75001" pattern="\\d{5}" maxlength="5"></label>
  </form>
  <p id="strefa-wynik" class="note" aria-live="polite"></p>
  <ul class="pill-links" id="strefa-sieci"></ul>
  <h2>Les enseignes par département</h2>
  ${tabela}
  <p class="note">Départements et codes postaux : <a href="https://geo.api.gouv.fr/">API Découpage administratif</a>. Fond de carte : <a href="https://france-geojson.gregoiredavid.fr/">France GeoJSON</a> (Licence Ouverte). Les prix peuvent varier selon le magasin.</p>
  <script type="application/json" id="strefa-dane">${JSON.stringify(dane).replaceAll('<', '\\u003c')}</script>
  <script>(()=>{const D=JSON.parse(document.getElementById('strefa-dane').textContent),sel=document.getElementById('strefa-woj'),kod=document.getElementById('strefa-kod'),out=document.getElementById('strefa-wynik'),lista=document.getElementById('strefa-sieci');
  const pokaz=s=>{let total=0;document.querySelectorAll('[data-dep]').forEach(e=>{const ok=!s||e.dataset.dep===s;e.style.display=ok?'':'none';if(ok&&e.tagName==='TR')total++});const w=D.dep.find(x=>x.s===s);document.querySelectorAll('.strefa-tab tr[data-woj]').forEach(r=>r.classList.toggle('strefa-wybrana',r.dataset.woj===s));
   if(!w){const label=document.querySelector('#zone span');if(label) label.textContent='Zone';out.textContent='Toute la France.';lista.innerHTML='';try{localStorage.removeItem('zone-v1')}catch{};return}
   out.textContent=!w.sieci?w.n+' · '+(total?total+' magasin'+(total>1?'s':'')+' avec relevés.':'Aucun relevé local. Les relevés des autres départements restent consultables.'):w.n+' : '+w.sieci.length+' enseigne'+(w.sieci.length>1?'s':'')+' sur les ${sieci.length} que nous comparons.';
   lista.innerHTML=(w.sieci||[]).map(n=>'<li>'+n+'</li>').join('');
   try{localStorage.setItem('zone-v1',JSON.stringify({s:w.s,n:w.n,sieci:w.sieci}))}catch{}
   const z=document.querySelector('#zone span');if(z)z.textContent=w.n};
  let zap=null;try{zap=JSON.parse(localStorage.getItem('zone-v1')||'null')}catch{}
  if(zap){sel.value=zap.s;pokaz(zap.s)}
  sel.onchange=()=>{kod.value='';pokaz(sel.value)};
  // Departamento a partir del código postal: las dos primeras cifras (20 = Corse: 2A/2B; 97x = outre-mer, tres cifras).
  const cible=/^#magasin-([0-9]+)$/.exec(location.hash)
  const ligne=cible && document.getElementById(cible[0].slice(1))
  if(ligne){ligne.style.display='';ligne.scrollIntoView({block:'center'})}
  kod.oninput=()=>{const v=kod.value.trim();if(v.length!==5)return;const s=D.codes[v];if(s){sel.value=s;pokaz(s)}else out.textContent='Code inconnu ou partagé entre plusieurs départements. Choisissez votre département dans la liste.'};
  document.getElementById('strefa-form').onsubmit=e=>e.preventDefault()})()</script>`
  return {
    path: 'zone/', title: 'Votre zone : les enseignes de votre département', html, section: 'zone', realne: true,
    description: 'Quelles enseignes ont des magasins dans votre département ? Choisissez votre département ou saisissez votre code postal.'
  }
}
