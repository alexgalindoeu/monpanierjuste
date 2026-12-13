// Funciones puras. Las coincidencias de texto nunca definen equivalencias.
const Courses = (()=>{
 const clean=s=>s.toLowerCase().replaceAll('œ','oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/(\d),(\d)/g,'$1.$2').replace(/(\d)(kg|ml|cl|g|l)\b/g,'$1 $2')
  .replace(/[^a-z0-9.]+/g,' ').trim()
 const aliases={__proto__:null,patate:'pomme de terre',yogourt:'yaourt',yoghourt:'yaourt',bouteille:'',litre:'l',kilo:'kg',gramme:'g',soda:'cola',pq:'papier toilette',lessives:'lessive'}
 const words=s=>clean(s).split(' ').flatMap(w=>{
  if(w==='pates')return ['spaghetti']
  const k=w.length>3?w.replace(/s$/,''):w
  return (aliases[k]??k).split(' ')
 }).filter(w=>w&&!['du','de','des','le','la','les','un','une','d','en'].includes(w))
 function near(a,b){
  if(a.length<4||b.length<4||Math.abs(a.length-b.length)>1||/\d/.test(a+b))return false
  if(a.length>b.length)[a,b]=[b,a]
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
 }
 function create(products,groups,cats){
  const index=products.map(([name,,brand,cat,n,u],i)=>{
   const family=groups.find(g=>g.ids.includes(i))?.family[0]||''
   const size=u==='kg'?n*1000+' g':u==='l'?n*100+' cl '+n*1000+' ml':n+' pieces'
   return {i,main:words(name+' '+brand),extra:words([family,cats[cat+1],n,u,size].join(' ')),name:clean(name)}
  })
  return query=>{
   const measures=[]
   const text=clean(query).replace(/\b(\d+(?:\.\d+)?)\s*(kg|g|l|ml|cl)\b/g,(_,number,u)=>{
    measures.push([u.endsWith('g')?'kg':'l',Number(number)*({kg:1000,g:1,l:1000,cl:10,ml:1})[u]])
    return ' '
   })
   const terms=words(text)
   if(!terms.length&&!measures.length)return query.trim()?[]:index.map(x=>x.i)
   return index.map(({i,main,extra,name})=>{
    if(measures.some(([u,n])=>products[i][5]!==u||Math.round(products[i][4]*1000)!==Math.round(n)))return null
    const tokens=[...main,...extra]
    let score=name===clean(query)?-10:0
    for(const w of terms){
     if(main.includes(w))continue
     if(extra.includes(w)){score++;continue}
     if(/^\d/.test(w))return null
     if(tokens.some(t=>t.startsWith(w))){score+=2;continue}
     if(main.some(t=>near(w,t))){score+=5;continue}
     return null
    }
    return {i,score}
   }).filter(Boolean).sort((a,b)=>a.score-b.score||a.i-b.i).map(x=>x.i)
  }
 }
 function parse(text,find){
  return text.split(/[\n;]+|,(?!\d)/).map(s=>s.trim().replace(/^[-•]\s*/,'')).filter(Boolean).map(line=>{
   const m=line.match(/^(\d{1,2})\s*[x×]\s*(.+)$/i)||line.match(/^(\d{1,2})\s+(?!kg\b|g\b|cl\b|ml\b|l\b|oeufs?\b|œufs?\b)(.+)$/i)
   const query=m?m[2]:line
   return {line,n:m?Number(m[1]):1,ids:find(query)}
  })
 }
 function plans(ids,stores,qty,price){
  const result=[]
  for(let a=0;a<stores.length;a++)for(let b=a;b<stores.length;b++){
   const lines=ids.map(i=>{
    const left=price(i,a),right=price(i,b)
    const valid=v=>Number.isSafeInteger(v)&&v>0
    const j=valid(left)&&(!valid(right)||left<=right)?a:b
    const v=j===a?left:right
    return {i,j,cost:valid(v)?v*qty(i):null}
   })
   if(lines.some(l=>l.cost===null))continue
   const shops=[...new Set(lines.map(l=>l.j))]
   if((a!==b&&shops.length<2)||!shops.length)continue
   result.push({shops,lines,total:lines.reduce((s,l)=>s+l.cost,0)})
  }
  return result.sort((a,b)=>a.total-b.total||a.shops.length-b.shops.length)
 }
 return {create,parse,plans}
})()
if(typeof module!=='undefined')module.exports=Courses
