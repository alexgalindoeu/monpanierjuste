const dialog=document.querySelector('dialog'),article=dialog.querySelector('article')
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let list=read('mpj-notes',[])
if(!Array.isArray(list))list=[]
function count(){document.querySelector('[data-lista]').textContent=list.length}
function save(){try{localStorage.setItem('mpj-notes',JSON.stringify(list))}catch{}count()}
function open(){dialog.showModal()}
document.querySelector('#close').onclick=()=>dialog.close()
document.querySelector('#menu').onclick=e=>{
 const button=e.currentTarget
 const expanded=button.getAttribute('aria-expanded')!=='true'
 button.setAttribute('aria-expanded',expanded)
 document.body.classList.toggle('menu-open',expanded)
}
function showList(){
 article.replaceChildren()
 const heading=document.createElement('h2')
 heading.textContent='Ma liste de courses'
 const form=document.createElement('form'),input=document.createElement('input'),add=document.createElement('button')
 input.placeholder='Un produit à ajouter';input.ariaLabel='Produit';input.required=true;input.maxLength=120
 add.textContent='Ajouter';form.append(input,add)
 article.append(heading,form)
 form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;list.push({name:input.value.trim(),done:false});save();showList()}
 list.forEach((item,index)=>{
  const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input'),text=document.createElement('span'),remove=document.createElement('button')
  row.className='note-row';check.type='checkbox';check.checked=!!item.done;text.textContent=item.name
  check.onchange=()=>{item.done=check.checked;save()}
  remove.textContent='×';remove.ariaLabel='Retirer '+item.name;remove.onclick=()=>{list.splice(index,1);save();showList()}
  label.append(check,text);row.append(label,remove);article.append(row)
 })
 if(!dialog.open)open()
 input.focus()
}
document.querySelector('#bag').onclick=showList
document.querySelector('#zone').onclick=()=>{
 article.innerHTML='<h2>Votre code postal</h2><form><label>Code postal<input name="postcode" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required></label><button>Enregistrer</button></form><p>Les magasins de votre zone seront disponibles avec le catalogue.</p>'
 const input=article.querySelector('input');input.value=read('mpj-postcode','')
 article.querySelector('form').onsubmit=e=>{e.preventDefault();try{localStorage.setItem('mpj-postcode',JSON.stringify(input.value))}catch{}document.querySelector('#zone').textContent=input.value;dialog.close()}
 open();input.focus()
}
const postcode=read('mpj-postcode','')
if(postcode)document.querySelector('#zone').textContent=postcode
const query=new URLSearchParams(location.search).get('q')
if(query&&document.querySelector('#search-summary')){
 document.querySelector('#query').value=query
 document.querySelector('#search-summary').textContent='Recherche « '+query+' »'
}
count()
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{
 document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
 document.querySelector('#empty-results').textContent=button.dataset.view==='Favoris'?'Vos favoris apparaîtront ici.':'Le catalogue est en préparation.'
})
document.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{
 document.querySelectorAll('[data-filter]').forEach(el=>el.classList.toggle('chosen',el===button))
 document.querySelector('#empty-results').textContent='Le catalogue est en préparation.'
})
