// Portada: muestra la zona elegida y redirige los enlaces antiguos #liste y #guides.
(()=>{
 const zona=document.getElementById('pt-strefa')
 try{
  const z=JSON.parse(localStorage.getItem('zone-v1')||'null')
  if(zona&&z&&z.n){
   // Todo dentro del enlace: «Votre zone : X · changer»
   const a=zona.querySelector('a');a.textContent='Votre zone : '
   const b=document.createElement('b');b.textContent=z.n
   a.append(b,' · changer')
  }
 }catch{}
 // Enlaces cortos: #liste lleva a la página liste/ y #guides a la sección guides/.
 if(location.hash==='#liste')location.replace('liste/')
 else if(location.hash==='#guides')location.replace('guides/')
 window.addEventListener('hashchange',()=>{if(location.hash==='#guides')location.replace('guides/')})
})()
