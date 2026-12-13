# Iconos de Cena Koszyka

## Qué hay

- **26 iconos de apartados y categorías** (`<nombre>.svg`), todos generados por `generar-iconos.mjs`.
  - Apartados: `porownywarka`, `sklepy`, `ceny`, `jak-to-dziala`, `pytania`, `koszyk`, `lista-zakupow`, `promocje`, `obnizki`, `niedziele-handlowe`, `ulubione`.
  - Categorías: `owoce-i-warzywa`, `nabial-jaja-sery`, `mieso-i-wedliny`, `ryby`, `pieczywo`, `spizarnia`, `napoje`, `kawa-herbata`, `slodycze-i-przekaski`, `mrozonki`, `chemia-dom`, `higiena`, `dla-dzieci`, `dla-zwierzat`, `alkohole`.
- **Iconos de la aplicación**: `icono-192.png`, `icono-512.png`, `icono-maskable-512.png` (con margen de seguridad sobre verde) y `apple-touch-icon.png` (180 px). Salen de `../favicon.svg`. Son los mismos cuatro archivos y tamaños que usa la carpeta de iconos de Mapafiscal.
- `vista-previa.html`: hoja de revisión con todos los iconos (a 24 px, 48 px y dentro de una pastilla de 18 px), la versión sobre fondo verde, los iconos de la aplicación y los logos de `../brands/`, sobre marfil. Usa rutas relativas (`../brands/`, `../fonts/`): ábrela servida desde la raíz del proyecto, por ejemplo con `python -m http.server` en la raíz y la dirección `/iconos/vista-previa.html`.
- `generar-iconos.mjs`: el generador.

## Estilo

- Cuadrícula de 24×24 (`viewBox="0 0 24 24"`) con unos 2 px de margen.
- Trazo de 2 px, extremos y uniones redondeados, sin relleno. Es el grosor del asa del logotipo (5,5 sobre 64 ≈ 2 sobre 24).
- Colores de la marca, tomados de `style.css` y `logo.svg`: trazo en verde `#103e35` y un único acento plano en amarillo `#ffca3b` por icono, como la etiqueta del logo. El fondo de referencia es marfil `#faf8ef`. Solo modo claro. Sin degradados, sombras ni texto incrustado.
- El trazo va en `currentColor` y la raíz lleva `color="#103e35"`. Como `<img>` se ven verdes. Incrustados en el HTML, heredan el color del texto (por ejemplo, marfil sobre verde en un botón activo). El acento está en `<g class="acento">`, así que se puede cambiar o apagar por CSS (`.acento{fill:none}`).
- Son decorativos (`aria-hidden="true"`, `focusable="false"`). El nombre lo da el texto de al lado. Si un icono va solo, como en un botón sin texto, ponle `aria-label` al botón o `alt` a la imagen.

## Cómo se generaron

Se sigue el método de Mapafiscal: no se dibujan a mano en un editor. Los dibujos están en el objeto `ICONOS` de `generar-iconos.mjs` como trazados SVG, y el script escribe los archivos. Los PNG de la aplicación se hacen con Edge o Chrome sin interfaz (`--headless --screenshot`), igual que `tools/generar_imagenes.mjs` de Mapafiscal, sin dependencias.

## Cómo regenerarlos

Desde la raíz del proyecto, con Node 24:

```
node iconos/generar-iconos.mjs          # SVG + vista-previa.html
node iconos/generar-iconos.mjs --png    # además, los PNG de la aplicación (necesita Edge o Chrome; NAVEGADOR=<ruta> para otro)
```

- Para cambiar o añadir un icono, edita su entrada en `ICONOS`: `a` es el acento amarillo y `t` son los trazos. Vuelve a ejecutar el script. No edites los `.svg` a mano, porque se sobrescriben.
- Repite el paso con `--png` si cambia `favicon.svg`.
- La vista previa vuelve a leer `../brands/` cada vez, así que también se regenera al añadir logos.

## Integración (pendiente, la hace la sesión principal)

- `build.mjs` y `server.mjs` solo sirven los archivos de su lista: hay que añadir `iconos/*.svg` (y los PNG si se enlazan desde el manifest o con `<link rel="apple-touch-icon">`).
- `vista-previa.html` y `generar-iconos.mjs` son herramientas internas. No hace falta publicarlos.
