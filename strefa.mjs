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
    dep: Z.departements.map(w => ({ s: w.s, n: w.n, sieci: sieci.filter(s => ONLINE.has(s) || (w.sieci[s] || 0) >= MIN) })),
    codes: Z.codes
  }
  const logo = s => catalog.brandFiles[s] ? `<img src="${home}brands/${catalog.brandFiles[s]}" alt="" width="18" height="18" class="kt-logo">` : ''
  const online = [...ONLINE].filter(s => sieci.includes(s))
  const tabela = Z.departements.length ? `<div class="kt-wrap"><table class="kt strefa-tab"><caption>Nombre de magasins de chaque enseigne par département (OpenStreetMap, données au ${esc(Z.fecha)})</caption>
  <thead><tr><th scope="col">Département</th>${fisicas.map(s => `<th scope="col">${logo(s)}${esc(s)}</th>`).join('')}</tr></thead><tbody>
  ${Z.departements.map(w => `<tr data-woj="${w.s}"><th scope="row">${esc(w.n)}</th>${fisicas.map(s => { const n = w.sieci[s] || 0; return `<td${n < MIN ? ' class="strefa-brak"' : ''}>${n < MIN ? '–' : n.toLocaleString('fr-FR')}</td>` }).join('')}</tr>`).join('')}
  </tbody></table></div>` : '<p>Les données par département arrivent bientôt.</p>'
  const html = `<h1>Votre zone</h1>
  <p class="lede">Choisissez votre département ou saisissez votre code postal. Nous vous montrons quelles enseignes ont des magasins près de chez vous et signalons, sur les pages produits, celles qui n’y sont pas.</p>
  <form class="strefa-form" id="strefa-form">
    <label>Département<select id="strefa-woj"><option value="">— toute la France —</option>${Z.departements.map(w => `<option value="${w.s}">${esc(w.n)}</option>`).join('')}</select></label>
    <label>ou code postal<input id="strefa-kod" inputmode="numeric" autocomplete="postal-code" placeholder="75001" pattern="\\d{5}" maxlength="5"></label>
  </form>
  <p id="strefa-wynik" class="note" aria-live="polite"></p>
  <ul class="pill-links" id="strefa-sieci"></ul>
  <h2>Les enseignes par département</h2>
  ${tabela}
  <p class="note">Le nombre de magasins provient d’OpenStreetMap (© contributeurs OpenStreetMap, licence ODbL) et peut être incomplet.${online.length ? ` ${online.join(', ')} ${online.length > 1 ? 'sont des magasins' : 'est un magasin'} en ligne, toujours affiché${online.length > 1 ? 's' : ''}.` : ''} Les prix sont indicatifs et peuvent varier selon le magasin et la ville.</p>
  <script type="application/json" id="strefa-dane">${JSON.stringify(dane).replaceAll('<', '\\u003c')}</script>
  <script>(()=>{const D=JSON.parse(document.getElementById('strefa-dane').textContent),sel=document.getElementById('strefa-woj'),kod=document.getElementById('strefa-kod'),out=document.getElementById('strefa-wynik'),lista=document.getElementById('strefa-sieci');
  const pokaz=s=>{const w=D.dep.find(x=>x.s===s);document.querySelectorAll('.strefa-tab tr[data-woj]').forEach(r=>r.classList.toggle('strefa-wybrana',r.dataset.woj===s));
   if(!w){out.textContent='Nous affichons les prix de toutes les enseignes.';lista.innerHTML='';try{localStorage.removeItem('zone-v1')}catch{};return}
   out.textContent=w.n+' : '+w.sieci.length+' enseigne'+(w.sieci.length>1?'s':'')+' sur les ${sieci.length} que nous comparons.';
   lista.innerHTML=w.sieci.map(n=>'<li>'+n+'</li>').join('');
   try{localStorage.setItem('zone-v1',JSON.stringify({s:w.s,n:w.n,sieci:w.sieci}))}catch{}
   const z=document.querySelector('#zone span');if(z)z.textContent=w.n};
  let zap=null;try{zap=JSON.parse(localStorage.getItem('zone-v1')||'null')}catch{}
  if(zap){sel.value=zap.s;pokaz(zap.s)}
  sel.onchange=()=>{kod.value='';pokaz(sel.value)};
  // Departamento a partir del código postal: las dos primeras cifras (20 = Corse: 2A/2B; 97x = outre-mer, tres cifras).
  kod.oninput=()=>{const v=kod.value.replace(/\\s/g,'');if(!/^\\d{2,5}$/.test(v))return;const c=v.startsWith('97')&&v.length>=3?v.slice(0,3):v.slice(0,2);const s=D.codes[c];if(s){sel.value=s;pokaz(s)}else if(v.length===5)out.textContent='Code postal inconnu. Choisissez votre département dans la liste.'};
  document.getElementById('strefa-form').onsubmit=e=>e.preventDefault()})()</script>`
  return {
    path: 'zone/', title: 'Votre zone : les enseignes de votre département', html, section: 'zone', realne: true,
    description: 'Quelles enseignes ont des magasins dans votre département ? Choisissez votre département ou saisissez votre code postal.'
  }
}
