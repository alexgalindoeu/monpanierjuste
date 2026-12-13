// Zonas ficticias de demostración. Nunca se pide una dirección al visitante.
var selectedDemoZone;
function storeZones(){
  return t([['75001','Paris'],['69002','Lyon'],['13001','Marseille'],['59000','Lille']],
           [['00-001','Warszawa'],['31-001','Kraków'],['80-001','Gdańsk'],['50-001','Wrocław']]);
}
function demoZone(){
  if(selectedDemoZone===undefined){
    selectedDemoZone=0;
    try {const z=Number(localStorage.getItem('demo-zone-'+countryIndex));if([1,2,3,4].includes(z))selectedDemoZone=z;}catch{}
  }
  return selectedDemoZone;
}
function zoneLabel(){return demoZone()?storeZones()[demoZone()-1][0]:''}
function zonePrice(i,j){
  const z=demoZone();
  return z?((i*3+j*7+z*4+countryIndex)%11)-5:0;
}
function showStores(){
  const z=demoZone(), zones=storeZones();
  const days=t(['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],['Pon','Wt','Śr','Czw','Pt','Sob','Niedz']);
  const closed=t('Fermé','Zamknięte');
  const html=`<section class="shopzones"><style>
    .shopzones h2{margin:0 36px 12px 0;font:700 29px Archivo,sans-serif}
    .shopzones p{font-size:14px;line-height:1.45;color:#496459}
    .shopzones select{display:block;width:100%;margin:7px 0 15px;border:1px solid #76938a;border-radius:8px;padding:12px;background:#fffdf7}
    .shopzones details{border-top:1px solid #103e3536}
    .shopzones summary{cursor:pointer;padding:15px 0;font-weight:bold}
    .shopzones summary small{display:block;margin:4px 0 0 18px;font-weight:400}
    .shopzones .weekrow{display:flex;justify-content:space-between;font-size:14px;padding:4px 0;font-variant-numeric:tabular-nums}
    .shopzones .holiday{margin-top:7px;color:#963716}
    .shopzones button{background:#103e35;color:white;border-radius:25px;padding:11px 16px;margin:12px 0 16px}
    </style>
    <h2>${t('Magasins et horaires','Sklepy i godziny otwarcia')}</h2>
    <p>${t('Démonstration. Magasins, prix et horaires fictifs. Le choix de la zone ajuste les prix du catalogue et de la liste.', 'Wersja demonstracyjna. Sklepy, ceny i godziny są fikcyjne. Wybór strefy zmienia ceny w katalogu i na liście.')}</p>
    <label>${t('Ville et code postal','Miasto i kod pocztowy')}
    <select id="demo-store-zone"><option value="0">${t('Sans zone · prix de référence','Bez strefy · ceny bazowe')}</option>
    ${zones.map(([zip,city],n)=>`<option value="${n+1}" ${z===n+1?'selected':''}>${city} · ${zip}</option>`).join('')}</select></label>
    ${stores.map((name,j)=>{
      const k=(z+j)%4, hours=['08:00 – 20:00','08:30 – 21:00','07:30 – 20:30','09:00 – 21:00'][k];
      return `<details ${j===0?'open':''}><summary>${name}<small>${z?zones[z-1][1]+' · '+zoneLabel():t('Exemple de magasin','Przykładowy sklep')}</small></summary>
       ${days.map((day,d)=>`<div class="weekrow"><span>${day}</span><span>${d===6?(countryIndex||k===1?closed:'09:00 – 12:30'):d===5?'08:00 – 19:00':hours}</span></div>`).join('')}
       <div class="weekrow holiday"><strong>${t('25 déc. et 1ᵉʳ janv.','25 grudnia i 1 stycznia')}</strong><span>${closed}</span></div>
       <button type="button" data-store="${j}">${t('Voir les produits','Zobacz produkty')} →</button></details>`
    }).join('')}</section>`;
  modal(html);
  const area=document.querySelector('dialog .shopzones');
  area.querySelector('select').onchange=e=>{
    selectedDemoZone=Number(e.target.value);
    try{localStorage.setItem('demo-zone-'+countryIndex,String(selectedDemoZone))}catch{}
    render();showStores();document.querySelector('#demo-store-zone').focus();
  };
  area.querySelectorAll('[data-store]').forEach(b=>b.onclick=()=>{
    selectTab(0);shop=Number(b.dataset.store);render();document.querySelector('dialog').close();
  });
}
