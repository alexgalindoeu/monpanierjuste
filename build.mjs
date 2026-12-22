import {pages,paginaPortada,pagina404,NOINDEX} from './pages.mjs'
import {legalPages} from './site.mjs'
import {KATALOG} from './katalog.mjs'
import {robotsTxt,manifest,llmsTxt,sitemapUrls,sitemapNoticias,sitemapIndex,fechaActualizacion,esNoindexSiempre,MAX_URLS_SITEMAP} from './seo.mjs'
import {seccionPoradniki,DIR_IMAGENES} from './poradniki-sitio.mjs'
import {indiceBuscador} from './buscador.mjs'
import catalog from './data.js' // solo para las marcas (brands/)
import {copyFile,readFile,mkdir,writeFile,readdir,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// Los borradores de poradniki/articulos/ solo se ven en la vista previa local (server.mjs); jamás se publican.
if(process.env.PORADNIKI_BORRADORES)throw Error('PORADNIKI_BORRADORES es solo para la vista previa local (server.mjs): quítala para compilar')
for(const [country,repo] of [[1,'onachetequoi']]){
 const folder='./dist'
 await mkdir(folder,{recursive:true})
 await mkdir(folder+'/fonts',{recursive:true})
 for(const file of ['archivo.ttf','OFL.txt','ibmplexmono.ttf','ibmplexmono.txt','publicsans.ttf','publicsans.txt'])await copyFile('fonts/'+file,folder+'/fonts/'+file)
 await mkdir(folder+'/ilustraciones',{recursive:true})
 for(const file of (await readdir('ilustraciones')).filter(f=>f.endsWith('.svg')))await copyFile('ilustraciones/'+file,folder+'/ilustraciones/'+file)
 await mkdir(folder+'/iconos',{recursive:true})
 for(const file of (await readdir('iconos')).filter(f=>/\.(svg|png)$/.test(f)))await copyFile('iconos/'+file,folder+'/iconos/'+file)
 await mkdir(folder+'/brands',{recursive:true})
 for(const file of Object.values(catalog.brandFiles))await copyFile('brands/'+file,folder+'/brands/'+file)
 // Versión del CSS y de los scripts en cada publicación: el navegador no reutiliza la copia vieja de caché.
 const v=createHash('sha1').update((await Promise.all(['style.css','etiqueta.css','etiqueta.js','recherche.js','liste.js','accueil.js','barre.js','katalog.js'].map(f=>readFile(f,'utf8')))).join('')).digest('hex').slice(0,8)
 const version=html=>html.replace(/((?:href|src)="[^"]*?\.(?:css|js))"/g,'$1?v='+v+'"')
 // Índice del buscador (extensión .txt: dist no admite .json). Las fotos van aparte y se piden después.
 const ib=indiceBuscador()
 await mkdir(folder+'/recherche',{recursive:true})
 await writeFile(folder+'/recherche/index.txt',ib.indeks)
 await writeFile(folder+'/recherche/photos.txt',ib.fotos)
 const todas=pages()
 for(const [path,page] of todas){
  await mkdir(folder+'/'+path,{recursive:true})
  await writeFile(folder+'/'+path+'index.html',version(page))
 }
 // Guides (carpeta poradniki/, ruta guides/): feed RSS e imágenes de los artículos (las páginas ya van en `todas`). Los borradores no entran aquí.
 const poradniki=seccionPoradniki()
 await writeFile(folder+'/guides/feed.xml',poradniki.feedXml)
 await mkdir(folder+'/guides/img',{recursive:true})
 for(const file of (await readdir(DIR_IMAGENES)).filter(f=>/\.(svg|png|jpe?g|webp|gif)$/i.test(f)))await copyFile(DIR_IMAGENES+file,folder+'/guides/img/'+file)
 // Portada real generada desde el catálogo (ya no se copia el index.html de demostración).
 await writeFile(folder+'/index.html',version(paginaPortada().replace('<head>','<head><meta name="preview" content="static">')))
 // --- SEO (ver seo.mjs: LANZADO decide noindex y la línea Sitemap de robots.txt) ---
 const fecha=KATALOG?.fecha||new Date().toISOString().slice(0,10) // lastmod = fecha de los datos; la fecha de compilación no se usa
 const fechaLegal=new Map(legalPages().map(([path,,,html])=>[path,fechaActualizacion(html)||fecha]))
 const esFicha=path=>/^produits\/[^/]+\/[^/]+\/[^/]+\/$/.test(path) // produits/<cat>/<sub>/<slug>/
 const esPoradniki=path=>path.startsWith('guides/')
 const indexables=['',...todas.keys()].filter(p=>!esNoindexSiempre(p)&&!NOINDEX.has(p)) // fichas pobres y páginas en preparación: fuera del sitemap
 const sekcje=indexables.filter(p=>!esFicha(p)&&!esPoradniki(p)).map(p=>[p,fechaLegal.get(p)||fecha]) // guides/ tiene su propio sitemap (lastmod por artículo)
 const fichas=indexables.filter(esFicha).map(p=>[p,fecha])
 await rm(folder+'/sitemaps',{recursive:true,force:true})
 await mkdir(folder+'/sitemaps',{recursive:true})
 const ficherosSitemap=['sitemaps/sections.xml']
 await writeFile(folder+'/sitemaps/sections.xml',sitemapUrls(sekcje))
 if(poradniki.sitemap.length){
  ficherosSitemap.push('sitemaps/guides.xml')
  await writeFile(folder+'/sitemaps/guides.xml',sitemapUrls(poradniki.sitemap))
 }
 if(poradniki.noticias.length){ // sitemap de Google News: solo noticias de los últimos 2 días
  ficherosSitemap.push('sitemaps/guides-news.xml')
  await writeFile(folder+'/sitemaps/guides-news.xml',sitemapNoticias(poradniki.noticias))
 }
 for(let i=0;i*MAX_URLS_SITEMAP<fichas.length;i++){
  const f='sitemaps/produits-'+(i+1)+'.xml'
  ficherosSitemap.push(f)
  await writeFile(folder+'/'+f,sitemapUrls(fichas.slice(i*MAX_URLS_SITEMAP,(i+1)*MAX_URLS_SITEMAP)))
 }
 await writeFile(folder+'/sitemap.xml',sitemapIndex(ficherosSitemap,fecha))
 await writeFile(folder+'/robots.txt',robotsTxt())
 await writeFile(folder+'/llms.txt',llmsTxt({fecha,nSieci:KATALOG?.cadenas.length||0,nProductos:KATALOG?.productos.length||0}))
 await writeFile(folder+'/manifest.webmanifest',manifest())
 await writeFile(folder+'/404.html',version(pagina404()))
 // Clave de IndexNow (opcional): un <32 hex>.txt en la raíz del proyecto cuyo contenido es su propio nombre.
 for(const f of await readdir('.'))if(/^[0-9a-f]{32}\.txt$/.test(f)&&(await readFile(f,'utf8')).trim()===f.slice(0,32))await copyFile(f,folder+'/'+f)
 console.log('Sitemaps:',ficherosSitemap.length,'ficheros;',sekcje.length,'secciones;',fichas.length,'fichas;',NOINDEX.size,'páginas con noindex propio')
 for(const a of poradniki.avisos)console.warn('AVISO guides:',a)
 console.log('Guides:',poradniki.publicados.length,'publicados;',poradniki.borradores.length,'borradores;',poradniki.programados.length,'programados (no se publican)')
 for(const file of ['accueil.js','barre.js','katalog.js','recherche.js','liste.js','logo.svg','favicon.svg','style.css','etiqueta.css','etiqueta.js'])await copyFile(file,folder+'/'+file)
}
