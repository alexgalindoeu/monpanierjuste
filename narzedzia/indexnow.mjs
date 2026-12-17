// IndexNow (Bing, Yandex, Seznam…): avisa de las URLs nuevas o modificadas tras publicar.
//
// INERTE HASTA EL LANZAMIENTO: mientras seo.mjs tenga LANZADO = false, el script se niega a enviar
// nada. No hay ninguna clave creada ni se contacta con ningún servicio al importarlo.
//
// Requisito previo (a mano, el día del lanzamiento):
//   1. Inventar una clave de 32 caracteres hexadecimales (p. ej. node -e "console.log(require('crypto').randomBytes(16).toString('hex'))").
//   2. Crear en la raíz del proyecto el fichero <clave>.txt con la propia clave como contenido.
//      build.mjs lo copia a dist/ y IndexNow lo comprueba en https://onachetequoi.fr/<clave>.txt.
//   3. Generar y publicar el sitio (node build.mjs) y, después:
//
//   node narzedzia/indexnow.mjs --todas --seco                 lista todas las URLs de dist/sitemaps (no envía)
//   node narzedzia/indexnow.mjs --todas --enviar               primera vez: avisa de todas
//   node narzedzia/indexnow.mjs --anterior <carpeta> --enviar  solo las nuevas o con lastmod distinto respecto a
//                                                              <carpeta> (copia del dist/sitemaps anterior)
// Sin --enviar siempre es un ensayo (no hace ninguna petición).
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {BASE_URL,LANZADO} from '../seo.mjs'

const RAIZ=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const HOST=new URL(BASE_URL).host
const API='https://api.indexnow.org/indexnow'
const MAX=10000 // límite de URLs por envío

export function clave(dir=RAIZ){
 const c=readdirSync(dir).filter(f=>/^[0-9a-f]{32}\.txt$/.test(f)).filter(f=>readFileSync(join(dir,f),'utf8').trim()===f.slice(0,32))
 if(c.length!==1)throw new Error('Se esperaba un fichero <clave>.txt de IndexNow en la raíz, hay '+c.length)
 return c[0].slice(0,32)
}
// Map url → lastmod de todos los sitemaps de urlset de una carpeta (sections.xml, produits-N.xml…).
export function entradas(carpeta){
 const m=new Map()
 if(!existsSync(carpeta))return m
 for(const f of readdirSync(carpeta).filter(f=>f.endsWith('.xml')))
  for(const u of readFileSync(join(carpeta,f),'utf8').matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g))m.set(u[1].replaceAll('&amp;','&'),u[2]||'')
 return m
}
export const cambiadas=(antes,ahora)=>[...ahora].filter(([u,f])=>u.startsWith(BASE_URL)&&antes.get(u)!==f).map(([u])=>u)

async function main(){
 const a=process.argv.slice(2),enviar=a.includes('--enviar')
 const ahora=entradas(join(RAIZ,'dist','sitemaps'))
 let urls
 if(a.includes('--todas'))urls=[...ahora.keys()]
 else if(a.includes('--anterior'))urls=cambiadas(entradas(resolve(a[a.indexOf('--anterior')+1])),ahora)
 else{console.log('Uso: --todas | --anterior <carpeta>, con --enviar para enviar de verdad (sin él es un ensayo).');return}
 console.log('IndexNow: '+urls.length+' URL(s).')
 if(!enviar){urls.slice(0,20).forEach(u=>console.log('  '+u));return}
 if(!LANZADO){console.log('IndexNow: LANZADO = false en seo.mjs; no se envía nada.');return}
 const k=clave()
 for(let i=0;i<urls.length;i+=MAX){
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},
   body:JSON.stringify({host:HOST,key:k,keyLocation:BASE_URL+k+'.txt',urlList:urls.slice(i,i+MAX)})})
  console.log('IndexNow: respuesta '+r.status+' '+r.statusText) // 200/202 = recibido
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>console.log('IndexNow: error:',e.message))
