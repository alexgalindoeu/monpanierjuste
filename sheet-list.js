(()=>{
 const key='lista-v1-0'
 function read(){
  const raw=JSON.parse(localStorage.getItem(key)||'{}')
  const bag={}
  products.forEach((_,i)=>{if(Number.isInteger(raw?.[i])&&raw[i]>0&&raw[i]<=99)bag[i]=raw[i]})
  return bag
 }
 function paint(){
  try{
   const bag=read()
   document.querySelector('#sheet-count').textContent=Object.values(bag).reduce((a,b)=>a+b,0)
   document.querySelectorAll('[data-ref]').forEach(row=>{
    const n=bag[row.dataset.ref]||0
    row.hidden=false
    row.querySelector('output').textContent=n?n+' dans ma liste':''
    row.querySelector('[data-step="-1"]').hidden=!n
    row.querySelector('[data-step="1"]').disabled=n===99
    row.querySelector('[data-step="1"]').textContent=n?'+':'Ajouter'
   })
  }catch{document.querySelector('#sheet-message').textContent='Stockage local indisponible.'}
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-step]')
  if(!button)return
  const i=Number(button.closest('[data-ref]').dataset.ref)
  if(!products[i])return
  try{
   const bag=read(),step=Number(button.dataset.step)
   const n=Math.max(0,Math.min(99,(bag[i]||0)+step))
   if(n)bag[i]=n
   else delete bag[i]
   const progress=key+'-checked-private'
   if(!n||step>0){
    const checked=JSON.parse(localStorage.getItem(progress)||'[]')
    localStorage.setItem(progress,JSON.stringify(checked.filter(x=>x!==i)))
   }
   localStorage.setItem(key,JSON.stringify(bag))
   paint()
  }catch{document.querySelector('#sheet-message').textContent='Impossible de modifier la liste sur cet appareil.'}
 })
 window.addEventListener('storage',paint)
 window.addEventListener('pageshow',paint)
 paint()
})()
