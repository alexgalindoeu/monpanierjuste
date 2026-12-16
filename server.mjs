import catalog from './data.js'
import {pages,paginaPortada} from './pages.mjs'
import {indiceBuscador} from './buscador.mjs'
import {seccionPoradniki} from './poradniki-sitio.mjs'
import {sitemapUrls} from './seo.mjs'
const fichas=pages()
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const puerto = Number(process.env.PORT ?? process.argv[2] ?? 4188);
const archivos = new Map([
  ['fonts/publicsans.ttf','font/ttf'],['fonts/ibmplexmono.ttf','font/ttf'],
  ['fonts/archivo.ttf','font/ttf'],['fonts/OFL.txt','text/plain'],
  ['style.css', 'text/css'], ['accueil.js', 'text/javascript'],
  ['recherche.js','text/javascript'],['liste.js','text/javascript'],
  ['logo.svg','image/svg+xml'],['favicon.svg','image/svg+xml']
]);

const servidor = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const enviar = (estado, contenido = '{}', tipo = 'application/json') => {
    res.writeHead(estado, { 'Content-Type': tipo + '; charset=utf-8' });
    res.end(contenido);
  };
  try {
    const host = req.headers.host;
    if (!['localhost', '127.0.0.1'].some(h => host === h + ':' + req.socket.localPort))
      return enviar(403);
    if (req.headers.origin && req.headers.origin !== 'http://' + host) return enviar(403);
    const ruta = req.url.split('?')[0];
    if (!['GET', 'HEAD'].includes(req.method)) return enviar(405);
    const nombre = ruta.replace(/^\/(?:fr(?:\/|$))?/, '') || 'index.html';
    const ficha=fichas.get(nombre)
    if(ficha)return enviar(200,ficha,'text/html')
    if(Object.values(catalog.brandFiles).some(file=>nombre==='brands/'+file))
      return enviar(200,await readFile(join(raiz,nombre)),{'svg':'image/svg+xml','png':'image/png','ico':'image/x-icon'}[nombre.split('.').pop()])
    if(nombre==='recherche/index.txt')return enviar(200,indiceBuscador().indeks,'text/plain')
    if(nombre==='recherche/photos.txt')return enviar(200,indiceBuscador().fotos,'text/plain')
    if(/^(iconos|ilustraciones)\/vista-previa\.html$/.test(nombre))
      return enviar(200,await readFile(join(raiz,nombre)),'text/html')
    if(/^(iconos|brands)\/[a-z0-9-]+\.(svg|png)$/.test(nombre))
      return enviar(200,await readFile(join(raiz,nombre)),nombre.endsWith('.png')?'image/png':'image/svg+xml')
    if(/^ilustraciones\/[a-z0-9-]+\.svg$/.test(nombre))
      return enviar(200,await readFile(join(raiz,nombre)),'image/svg+xml')
    // Guides: feed RSS, sitemap de la sección e imágenes de los artículos (se sirven en guides/img/, viven en poradniki/img/).
    if(nombre==='guides/feed.xml')return enviar(200,seccionPoradniki().feedXml,'application/rss+xml')
    if(nombre==='sitemaps/guides.xml')return enviar(200,sitemapUrls(seccionPoradniki().sitemap),'application/xml')
    if(/^guides\/img\/[\w.-]+\.(svg|png|jpe?g|webp|gif)$/i.test(nombre))
      return enviar(200,await readFile(join(raiz,nombre.replace(/^guides/,'poradniki'))),{svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'}[nombre.split('.').pop().toLowerCase()])
    // Portada real, la misma que genera build.mjs.
    if(nombre==='index.html')return enviar(200,paginaPortada(),'text/html')
    if (!archivos.has(nombre)) return enviar(404);
    return enviar(200, await readFile(join(raiz, nombre)), archivos.get(nombre));
  } catch (error) {
    if (!res.headersSent) enviar(error.code === 'ENOENT' ? 404 : 500);
  }
});

servidor.listen(puerto, '127.0.0.1', () =>
  console.log('Servidor local en http://127.0.0.1:' + servidor.address().port));

