// Genera los iconos de Cena Koszyka (sin dependencias):
//   iconos/<nombre>.svg          iconos de apartados y categorías, 24×24, trazo 2, verde + acento amarillo
//   iconos/vista-previa.html     hoja de revisión: todos los iconos y los logos de brands/ sobre marfil
//   con --png además (usa Edge o Chrome sin interfaz, como Mapafiscal):
//   iconos/icono-192.png, icono-512.png          (manifest) de favicon.svg
//   iconos/icono-maskable-512.png                512×512 con margen de seguridad (Android)
//   iconos/apple-touch-icon.png                  180×180 (iOS)
//
//   node iconos/generar-iconos.mjs          (solo SVG y vista previa)
//   node iconos/generar-iconos.mjs --png    (también los PNG; NAVEGADOR=<ruta> para otro navegador)
//
// Los iconos se definen aquí abajo (ICONOS). Para cambiar uno, edita su dibujo y vuelve a ejecutar:
// nunca edites los .svg a mano, se sobrescriben.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "..");

// Identidad (style.css y logo.svg): verde #103e35, marfil #faf8ef, amarillo del logo #ffca3b.
const VERDE = "#103e35", MARFIL = "#faf8ef", AMARILLO = "#ffca3b";

// Cada icono: cuadrícula de 24 px, margen ~2 px, trazo 2 con extremos y uniones redondeados
// (el grosor del asa del logotipo: 5,5 sobre 64 ≈ 2 sobre 24). `a` es la forma de acento,
// rellena de amarillo y sin trazo, que va debajo; `t` son los trazos en currentColor.
// Como mucho un acento por icono, como la etiqueta amarilla del logo. Sin texto incrustado.
const ICONOS = {
  // ——— Apartados ———
  porownywarka: { pl: "Porównywarka", es: "Comparador",
    a: `<path d="M2 13h6a3 3 0 0 1-6 0z"/>`,
    t: `<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 6M5 7l3 6M19 7l-3 6M19 7l3 6M2 13h6a3 3 0 0 1-6 0zM16 13h6a3 3 0 0 1-6 0z"/><circle cx="12" cy="4" r=".6"/>` },
  sklepy: { pl: "Sklepy", es: "Supermercados",
    a: `<path d="M3.5 4h17L22 9H2z"/>`,
    t: `<path d="M3.5 4h17L22 9H2zM4 9v11h16V9M10 20v-6h4v6M2.5 20h19"/>` },
  ceny: { pl: "Ceny", es: "Precios",
    a: `<path d="M12 3H4a1 1 0 0 0-1 1v8l9 9 9-9z"/>`,
    t: `<path d="M12 3H4a1 1 0 0 0-1 1v8l9 9 9-9z"/><circle cx="7.5" cy="7.5" r="1.5"/>` },
  "jak-to-dziala": { pl: "Jak to działa", es: "Cómo funciona",
    a: `<path d="M3 20h5v-5h5v-5h5V5h3v15z"/>`,
    t: `<path d="M3 20h5v-5h5v-5h5V5h3M21 5v15H3"/>` },
  pytania: { pl: "Pytania", es: "Preguntas frecuentes",
    a: `<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/>`,
    t: `<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9.6 8.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.4v.3M12 14.6v.1"/>` },
  koszyk: { pl: "Koszyk", es: "Cesta",
    a: `<path d="M3 11h18l-2 9H5z"/>`,
    t: `<path d="M7 11V9a5 5 0 0 1 10 0v2M3 11h18l-2 9H5zM10 14v3M14 14v3"/>` },
  "lista-zakupow": { pl: "Lista zakupów", es: "Lista de la compra",
    a: `<rect x="9" y="2.5" width="6" height="3.5" rx="1"/>`,
    t: `<path d="M9 4H6.5A1.5 1.5 0 0 0 5 5.5v14A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-14A1.5 1.5 0 0 0 17.5 4H15M8.5 11l1.2 1.2L12 10M14 11h2M8.5 16l1.2 1.2L12 15M14 16h2"/><rect x="9" y="2.5" width="6" height="3.5" rx="1"/>` },
  promocje: { pl: "Promocje", es: "Promociones",
    a: `<circle cx="12" cy="12" r="9"/>`,
    t: `<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5l7-7"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/>` },
  obnizki: { pl: "Obniżki", es: "Bajadas de precio",
    a: `<path d="M3 6l6 6 4-4 7 7v5H3z"/>`,
    t: `<path d="M3 6l6 6 4-4 8 8M21 11v5h-5M3 20h18"/>` },
  "niedziele-handlowe": { pl: "Niedziele handlowe", es: "Domingos comerciales",
    a: `<rect x="13.5" y="13" width="4.5" height="4.5" rx=".8"/>`,
    t: `<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><rect x="13.5" y="13" width="4.5" height="4.5" rx=".8"/>` },
  ulubione: { pl: "Ulubione", es: "Favoritos",
    a: `<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.4 12 20 12 20z"/>`,
    t: `<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.4 12 20 12 20z"/>` },

  // ——— Categorías de alimentación y hogar ———
  "owoce-i-warzywa": { pl: "Owoce i warzywa", es: "Frutas y verduras",
    a: `<path d="M12 7.5c-2-1.4-7-1.4-7 4.5 0 4 3 9 5.5 9 1 0 1-.5 1.5-.5s.5.5 1.5.5c2.5 0 5.5-5 5.5-9 0-5.9-5-5.9-7-4.5z"/>`,
    t: `<path d="M12 7.5c-2-1.4-7-1.4-7 4.5 0 4 3 9 5.5 9 1 0 1-.5 1.5-.5s.5.5 1.5.5c2.5 0 5.5-5 5.5-9 0-5.9-5-5.9-7-4.5zM12 7.5c0-2 .5-3.5 1.5-4.5M12.5 6c.4-2 2.4-3.2 4.6-2.8-.4 2-2.4 3.2-4.6 2.8z"/>` },
  "nabial-jaja-sery": { pl: "Nabiał, jaja i sery", es: "Lácteos, huevos y quesos",
    a: `<path d="M7 11h10v5H7z"/>`,
    t: `<path d="M9 2.5h6M9.5 2.5V5L7 8.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8.5L14.5 5V2.5M7 11h10M7 16h10"/>` },
  "mieso-i-wedliny": { pl: "Mięso i wędliny", es: "Carne y embutidos",
    a: `<path d="M10.6 13.4C8.8 11.6 9 7.3 11.6 4.9c2.4-2.3 6.4-2.2 8.4-.3 2.1 2.1 1.8 6.4-.6 8.6-2.4 2.2-6.4 2.1-8.8.2z"/>`,
    t: `<path d="M10.6 13.4C8.8 11.6 9 7.3 11.6 4.9c2.4-2.3 6.4-2.2 8.4-.3 2.1 2.1 1.8 6.4-.6 8.6-2.4 2.2-6.4 2.1-8.8.2zM10.6 13.4l-4 4"/><circle cx="4.8" cy="17" r="1.7"/><circle cx="7" cy="19.2" r="1.7"/>` },
  ryby: { pl: "Ryby", es: "Pescado",
    a: `<path d="M6 12c2.4-3.4 5.4-5.5 8.8-5.5 2.9 0 5 2.2 6.2 5.5-1.2 3.3-3.3 5.5-6.2 5.5-3.4 0-6.4-2.1-8.8-5.5z"/>`,
    t: `<path d="M6 12c2.4-3.4 5.4-5.5 8.8-5.5 2.9 0 5 2.2 6.2 5.5-1.2 3.3-3.3 5.5-6.2 5.5-3.4 0-6.4-2.1-8.8-5.5zM6 12 2.5 8.5v7zM11 9.5c.8 1.5.8 3.5 0 5"/><circle cx="17" cy="11" r=".6"/>` },
  pieczywo: { pl: "Pieczywo", es: "Pan",
    a: `<path d="M6 20V10.5a3.5 3.5 0 0 1 0-7h12a3.5 3.5 0 0 1 0 7V20z"/>`,
    t: `<path d="M6 20V10.5a3.5 3.5 0 0 1 0-7h12a3.5 3.5 0 0 1 0 7V20zM9.5 13l1.5-1.5M13 16l1.5-1.5"/>` },
  spizarnia: { pl: "Spiżarnia: makaron, ryż, mąka", es: "Despensa: pasta, arroz, harina",
    a: `<path d="M6 13h12v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/>`,
    t: `<rect x="7" y="2.5" width="10" height="3.5" rx="1"/><path d="M8 6h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 13h12"/>` },
  napoje: { pl: "Napoje", es: "Bebidas",
    a: `<path d="M8 12h8v5H8z"/>`,
    t: `<path d="M10 2.5h4M10.5 2.5V6L8.5 9a2 2 0 0 0-.5 1.3V20a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20v-9.7a2 2 0 0 0-.5-1.3L13.5 6V2.5M8 12h8M8 17h8"/>` },
  "kawa-herbata": { pl: "Kawa i herbata", es: "Café y té",
    a: `<path d="M4 9h12v3H4z"/>`,
    t: `<path d="M4 9h12v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3c-.8 1 .8 2 0 3M12 3c-.8 1 .8 2 0 3M3 21.5h14"/>` },
  "slodycze-i-przekaski": { pl: "Słodycze i przekąski", es: "Dulces y aperitivos",
    a: `<circle cx="12" cy="12" r="4"/>`,
    t: `<circle cx="12" cy="12" r="4"/><path d="M8.2 10.8 3 8v8l5.2-2.8M15.8 10.8 21 8v8l-5.2-2.8M10.5 9.5l3 5"/>` },
  mrozonki: { pl: "Mrożonki", es: "Congelados",
    a: `<circle cx="12" cy="12" r="2.6"/>`,
    t: [0, 60, 120, 180, 240, 300].map(g => `<path transform="rotate(${g} 12 12)" d="M12 9.4V2.2M9.6 4.4 12 6.8l2.4-2.4"/>`).join("") + `<circle cx="12" cy="12" r="2.6"/>` },
  "chemia-dom": { pl: "Chemia i dom", es: "Limpieza y hogar",
    a: `<path d="M6 14h10v4H6z"/>`,
    t: `<path d="M8 3h6l3 2h-3v2H9zM9.5 7v3M12.5 7v3M8 10h6a2 2 0 0 1 2 2v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8a2 2 0 0 1 2-2zM6 14h10M6 18h10"/><circle cx="20" cy="3.5" r=".5"/><circle cx="21" cy="6.5" r=".5"/><circle cx="19.5" cy="9" r=".5"/>` },
  higiena: { pl: "Higiena", es: "Higiene",
    a: `<rect x="3" y="11" width="14" height="9" rx="3"/>`,
    t: `<rect x="3" y="11" width="14" height="9" rx="3"/><path d="M7 15.5h6"/><circle cx="16.5" cy="6" r="2.5"/><circle cx="10" cy="6" r="1.5"/><circle cx="20.5" cy="11" r="1"/>` },
  "dla-dzieci": { pl: "Dla dzieci", es: "Para niños",
    a: `<path d="M8.5 14.5h7v5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5z"/>`,
    t: `<path d="M10.5 6V4.5a1.5 1.5 0 0 1 3 0V6M8.5 9h7v10.5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5zM8.5 12.5H11M8.5 16H11"/><rect x="8" y="6" width="8" height="3" rx="1"/>` },
  "dla-zwierzat": { pl: "Dla zwierząt", es: "Para mascotas",
    a: `<path d="M12 13c-3 0-6 3.5-6 6 0 1.5 1.2 2 2.5 2 1.5 0 2.3-.8 3.5-.8s2 .8 3.5.8c1.3 0 2.5-.5 2.5-2 0-2.5-3-6-6-6z"/>`,
    t: `<path d="M12 13c-3 0-6 3.5-6 6 0 1.5 1.2 2 2.5 2 1.5 0 2.3-.8 3.5-.8s2 .8 3.5.8c1.3 0 2.5-.5 2.5-2 0-2.5-3-6-6-6z"/><circle cx="4.8" cy="11.5" r="1.8"/><circle cx="9" cy="6.5" r="2"/><circle cx="15" cy="6.5" r="2"/><circle cx="19.2" cy="11.5" r="1.8"/>` },
  alkohole: { pl: "Alkohole", es: "Bebidas alcohólicas",
    a: `<path d="M7 7h10a5 5 0 0 1-10 0z"/>`,
    t: `<path d="M7 3h10v4a5 5 0 0 1-10 0zM7 7h10M12 12v8.5M8 21h8"/>` },
};

function svg(nombre, { a, t }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" color="${VERDE}" aria-hidden="true" focusable="false">`
    + (a ? `<g class="acento" fill="${AMARILLO}" stroke="none">${a}</g>` : "") + t + `</svg>\n`;
}

const nombres = Object.keys(ICONOS);
for (const n of nombres) writeFileSync(join(AQUI, `${n}.svg`), svg(n, ICONOS[n]));
console.log(`${nombres.length} iconos SVG en iconos/`);

// ——— Vista previa ———
const marcas = existsSync(join(RAIZ, "brands"))
  ? readdirSync(join(RAIZ, "brands")).filter(f => /\.(svg|png|webp|ico)$/i.test(f)).sort() : [];
// Archivos antiguos que siguen en brands/ porque data.js aún los usa; se pueden borrar tras la integración.
const VIEJOS = { "intermarche.png": "stary – zastąpiony przez intermarche.svg", "leclerc.ico": "stary – zastąpiony przez leclerc.svg",
  "biedronka.png": "stary 16 px – brak lepszego źródła" };
const pngs = ["icono-192.png", "icono-512.png", "icono-maskable-512.png", "apple-touch-icon.png"].filter(f => existsSync(join(AQUI, f)));
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const tarjeta = n => `<figure><div class="m"><img src="${n}.svg" width="24" height="24" alt=""><img src="${n}.svg" width="48" height="48" alt=""><span class="pill"><img src="${n}.svg" width="18" height="18" alt="">${esc(ICONOS[n].pl)}</span></div><figcaption><b>${esc(ICONOS[n].pl)}</b><code>${n}.svg</code><span>${esc(ICONOS[n].es)}</span></figcaption></figure>`;
const apartados = nombres.slice(0, nombres.indexOf("owoce-i-warzywa"));
const categorias = nombres.slice(nombres.indexOf("owoce-i-warzywa"));
const html = `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cena Koszyka – ikony i logotypy sieci (podgląd)</title>
<meta name="robots" content="noindex">
<style>
@font-face{font-family:Archivo;src:url(../fonts/archivo.ttf);font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Public;src:url(../fonts/publicsans.ttf);font-weight:100 900}
@font-face{font-family:Plex;src:url(../fonts/ibmplexmono.ttf);font-weight:500}
*{box-sizing:border-box}
body{margin:0;background:${MARFIL};color:#152f2c;font:15px/1.45 Public,Arial,sans-serif}
main{width:min(1120px,92%);margin:auto;padding:32px 0 64px}
h1,h2{font-family:Archivo,sans-serif;font-stretch:117%;font-weight:755;letter-spacing:-.04em;margin:0}
h1{font-size:34px}h2{font-size:22px;border-top:2px solid ${VERDE};padding-top:14px;margin:36px 0 14px}
p{max-width:70ch;color:#415950}
code{font:500 12px Plex,monospace;color:#4e655b}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:10px}
figure{margin:0;padding:14px;border:1px solid #cdd6ce;border-radius:3px;background:#fffefa}
.m{display:flex;align-items:center;gap:14px;min-height:52px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid #cdd6ce;border-radius:999px;font-size:13px;white-space:nowrap;max-width:100%}
.m{flex-wrap:wrap}
figcaption{display:grid;margin-top:8px}figcaption b{font-weight:650}figcaption span{font-size:13px;color:#5d7268}
.neg{background:${VERDE};color:${MARFIL};padding:16px;border-radius:3px;display:flex;flex-wrap:wrap;gap:16px}
.neg svg{width:28px;height:28px}
.marcas{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.marcas figure{display:grid;gap:10px}
.marcas .big{height:64px;width:100%;object-fit:contain}
.chip{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid #cdd6ce;border-radius:999px;background:#fffefa;font-size:15px;width:max-content}
.chip img{width:22px;height:22px;object-fit:contain}
.marcas .old{opacity:.55;border-style:dashed}.nota{font:500 11px Plex,monospace;color:#b43e23}
</style></head><body><main>
<h1>Ikony i logotypy sieci</h1>
<p>Arkusz kontrolny (tylko do przeglądu, nie do publikacji). Ikony: siatka 24 px, kreska 2 px, zieleń #103e35 z żółtym akcentem #ffca3b, na tle kości słoniowej #faf8ef. Pokazane w 24 px, 48 px i w pigułce 18 px.</p>
<h2>Działy serwisu</h2>
<div class="grid">${apartados.map(tarjeta).join("")}</div>
<h2>Kategorie produktów</h2>
<div class="grid">${categorias.map(tarjeta).join("")}</div>
<h2>Na ciemnym tle (inline, currentColor)</h2>
<div class="neg">${nombres.map(n => svg(n, ICONOS[n]).replace(` color="${VERDE}"`, "").trim()).join("")}</div>
${pngs.length ? `<h2>Ikony aplikacji (PNG z favicon.svg)</h2>
<div class="m" style="gap:20px;align-items:end">${pngs.map(f => `<figure><img src="${f}" width="96" height="96" alt=""><figcaption><code>${f}</code></figcaption></figure>`).join("")}</div>` : ""}
<h2>Logotypy sieci (brands/)</h2>
<p>Znaki towarowe należą do ich właścicieli; używane wyłącznie do wskazania sieci. Źródła: <code>brands/FUENTES.md</code>.</p>
<div class="marcas">${marcas.map(f => `<figure${VIEJOS[f] ? ` class="old"` : ""}>${VIEJOS[f] ? `<span class="nota">${VIEJOS[f]}</span>` : ""}<img class="big" src="../brands/${f}" alt=""><span class="chip"><img src="../brands/${f}" alt="">${esc(f.replace(/\.[a-z]+$/, ""))}</span><code>${f}</code></figure>`).join("")}</div>
</main></body></html>
`;
writeFileSync(join(AQUI, "vista-previa.html"), html);
console.log(`iconos/vista-previa.html (${nombres.length} iconos, ${marcas.length} logos)`);

// ——— PNG de la aplicación (opcional, como tools/generar_imagenes.mjs de Mapafiscal) ———
if (process.argv.includes("--png")) {
  const CANDIDATOS = [process.env.NAVEGADOR,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean);
  const NAV = CANDIDATOS.find(p => existsSync(p));
  if (!NAV) { console.error("No encuentro Edge ni Chrome: indica la ruta con NAVEGADOR=…"); process.exit(1); }
  const fav = readFileSync(join(RAIZ, "favicon.svg"), "utf8").trim();
  const tmp = join(tmpdir(), "cenakoszyka-icono.html");
  const perfil = join(tmpdir(), "cenakoszyka-capturas");
  const icono = (lado, salida, margen = 0) => {
    const dentro = Math.round(lado * (1 - 2 * margen));
    writeFileSync(tmp, `<!doctype html><style>html,body{margin:0;width:${lado}px;height:${lado}px;overflow:hidden;background:${margen ? VERDE : "transparent"};display:grid;place-items:center}svg{width:${dentro}px;height:${dentro}px;display:block}</style>${fav}`);
    const destino = join(AQUI, salida);
    execFileSync(NAV, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--default-background-color=00000000", `--user-data-dir=${perfil}`, `--window-size=${lado},${lado}`,
      `--screenshot=${destino}`, pathToFileURL(tmp).href], { stdio: "ignore" });
    console.log(`iconos/${salida} (${lado}×${lado}, ${(readFileSync(destino).length / 1024).toFixed(1)} KB)`);
  };
  mkdirSync(AQUI, { recursive: true });
  icono(192, "icono-192.png");
  icono(512, "icono-512.png");
  icono(512, "icono-maskable-512.png", 0.1);
  icono(180, "apple-touch-icon.png");
  rmSync(tmp, { force: true });
}
