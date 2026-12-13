(()=>{
 const input=$('#query'),box=$('#suggest'),historyKey='mpj-recherches'
 let active=-1,options=[]
 const recent=()=>{try{return JSON.parse(localStorage.getItem(historyKey)||'[]').filter(x=>typeof x==='string').slice(0,5)}catch{return []}}
 function remember(q){
  if(q&&findFrench(q).length)$('#forget').hidden=false
  if(q&&findFrench(q).length)try{localStorage.setItem(historyKey,JSON.stringify([q,...recent().filter(v=>v!==q)].slice(0,5)))}catch{}
 }
 function hide(){box.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
 function choose(index){
  const item=options[index]
  if(!item)return
  input.value=item.q;tab=cat=0;hide();remember(item.q);render()
  if(item.i!=null)openProduct(item.i)
 }
 function suggest(){
  hide();box.replaceChildren()
  const q=input.value.trim()
  options=q?findFrench(q).slice(0,5).map(i=>({i,q:nameOf(i),label:[nameOf(i),products[i][2],pack(i)].filter(Boolean).join(' · ')})):recent().map(q=>({q,label:q}))
  if(!options.length)return
  options.forEach(({label,i},index)=>{
   const el=document.createElement('div')
   el.id='suggest-'+index;el.setAttribute('role','option');el.textContent=label
   const info=document.createElement('span')
   info.textContent=i==null?'Rechercher':money(shop<0?min(i):price(i,shop))
   el.append(info);el.onpointerdown=e=>e.preventDefault();el.onclick=()=>choose(index);box.append(el)
  })
  box.hidden=false;input.setAttribute('aria-expanded','true')
 }
 input.addEventListener('input',suggest)
 input.addEventListener('focus',suggest)
 input.addEventListener('blur',hide)
 input.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!box.hidden)e.preventDefault();hide();return}
  if(e.key==='Enter'&&active>=0){e.preventDefault();choose(active);return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault();if(box.hidden)suggest();if(!options.length)return
  active=active===-1?(e.key==='ArrowDown'?0:options.length-1):(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length
  Array.from(box.children).forEach((el,k)=>el.setAttribute('aria-selected',String(k===active)))
  input.setAttribute('aria-activedescendant',box.children[active].id)
  box.children[active].scrollIntoView({block:'nearest'})
 })
 $('#form').addEventListener('submit',()=>{remember(input.value.trim());hide()})
 $('#forget').onclick=()=>{try{localStorage.removeItem(historyKey)}catch{}hide();$('#forget').hidden=true}
 $('#forget').hidden=!recent().length
 input.addEventListener('focus',()=>{$('#forget').hidden=!recent().length})
 $('#paste-list').onclick=()=>{
  modal('<section class="bulk"><h2>Préparer ma liste</h2><p>Une ligne par produit. Pour plusieurs paquets, écrivez 2 × café.</p><textarea maxlength="3000" rows="6" aria-label="Liste de courses" placeholder="2 × café&#10;Lait entier&#10;6 œufs"></textarea><button id="review">Vérifier ma liste</button><div id="checks"></div></section>')
  const field=$('.bulk textarea'),checks=$('#checks')
  field.focus()
  field.oninput=()=>checks.replaceChildren()
  $('#review').onclick=()=>{
   const entries=Courses.parse(field.value,findFrench)
   checks.replaceChildren()
   if(!entries.length||entries.length>50){checks.textContent='Saisissez entre 1 et 50 lignes.';return}
   const controls=entries.map(({line,n,ids})=>{
    const row=document.createElement('label')
    row.textContent=line
    const select=document.createElement('select')
    select.add(new Option(ids.length?'Choisir ou ignorer':'Introuvable · ligne ignorée',''))
    ids.forEach(i=>select.add(new Option([nameOf(i),products[i][2],pack(i)].filter(Boolean).join(' · '),String(i))))
    if(ids.length===1)select.selectedIndex=1
    const count=document.createElement('input')
    count.type='number';count.min=1;count.max=99;count.value=n;count.ariaLabel='Nombre de paquets'
    row.append(select,count);checks.append(row)
    return {select,count}
   })
   const add=document.createElement('button'),summary=document.createElement('p')
   summary.setAttribute('role','status')
   checks.append(summary,add)
   function validate(){
    const batch=new Map()
    let ignored=0
    for(const {select,count} of controls){
     if(!select.value){ignored++;continue}
     const i=Number(select.value)
     batch.set(i,(batch.get(i)||0)+Number(count.value))
     if(!count.value||!count.checkValidity()||batch.get(i)+quantity(i)>99){
      add.disabled=true;summary.textContent='De 1 à 99 paquets au total par référence.';return
     }
    }
    summary.textContent='Lignes à choisir ou ignorées : '+ignored
    add.disabled=!batch.size
    add.textContent='Ajouter à ma liste ('+[...batch.values()].reduce((s,n)=>s+n,0)+')'
    return batch
   }
   checks.oninput=validate;validate()
   add.onclick=()=>{const batch=validate();if(!batch?.size)return;for(const [i,n] of batch)change(i,n);showBag()}
  }
 }
})()
