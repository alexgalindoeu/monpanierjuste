# Ilustraciones de productos

Dibujos genéricos propios de Cena Koszyka para los productos de la web polaca. No son fotos ni reproducen envases de marcas: son envases tipo (cartón, botella, bolsa, lata) o el alimento en sí, con un símbolo del contenido cuando hace falta distinguirlos (gota en la leche, naranja en el zumo, pez en la lata de atún).

## Qué hay

- **32 tipos de `BASICS`** (`sections-data.mjs`): un archivo por slug, por ejemplo `mleko-1-5.svg`, `kawa-mielona.svg`.
- **8 productos de demostración sin tipo propio** (`data.js`): `ogorek`, `awokado`, `pomarancze`, `brokul`, `kapsulki-do-prania`, `mydlo-w-plynie`, `worki-na-smieci`, `gabki-kuchenne`.
- **6 de reserva**: una por categoría (`kategoria-owoce-i-warzywa`, `kategoria-nabial-i-jaja`, `kategoria-spizarnia`, `kategoria-napoje`, `kategoria-dom`) y una general (`kategoria-inne`, bolsa de la compra).
- `mapa.json`: asigna cada slug de tipo (`typy`), cada clave de demostración `demo-NNN` (`produkty`) y cada categoría (`kategorie`) a su archivo, más `domyslna`. Orden de búsqueda recomendado: `produkty[key]` → `typy[slug]` → `kategorie[nombre]` → `domyslna`.
- `vista-previa.html`: cuadrícula con todas sobre el marfil de la web, con el nombre polaco y las claves que usan cada dibujo. Se abre directamente en el navegador.

## Criterios de estilo

- Lienzo `viewBox="0 0 64 64"`, dibujo dentro de unos 4–60 px. Se ven bien de 64 a 160 px.
- Trazo único en la etiqueta raíz: `stroke="#103e35" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"` y `fill="none"`. Ninguna pieza cambia el grosor. Solo se cambia el color del trazo en brillos o rayas interiores, y algunos detalles pequeños (poros, puntos) van con `stroke="none"`.
- No se usa `transform="scale"` (cambiaría el grosor del trazo); solo `translate` y `rotate`.
- Relleno plano, sin degradados, sombras, texto, logotipos ni referencias externas o scripts.
- Paleta:
  - identidad: verde oscuro `#103e35` (trazo), marfil `#faf8ef`, blanco cálido `#fffefa`, amarillo suave `#ffe59c`, amarillo `#ffca3b`, verdes `#b9dcc9` / `#7eb994` / `#417955`;
  - alimentos (los de `art.svg` y algunos tonos cercanos): rojo tomate `#f35a3d`, naranja `#f9ba3a` / `#f28b38`, crema `#fff0b8`, tostado `#dcb27a`, marrón `#a8693a`, marrón oscuro `#5a3a24`, aceite `#c9c35a`, agua `#d4e9e6`, cara lateral `#e6e1cf`, gris verdoso `#8fa79c`.
- Familias coherentes: lácteos en cartón con tejadillo (franja verde clara = 1,5 %, amarilla = entera, crema = nata); zumos en brik con tapón y lateral; aguas y cola en la misma botella PET (cola con líquido oscuro, gaseosa con burbujas).
- Peso: cada archivo ocupa menos de 1 KB.

## Cómo añadir una nueva

1. Copia el SVG más parecido (por ejemplo `sok-jablkowy.svg` para otro zumo) y renómbralo con el slug del tipo o producto, en minúsculas, sin tildes ni `ł`/`ż` (`ł`→`l`, `ż`/`ź`→`z`…).
2. Conserva la etiqueta `<svg …>` tal cual y cambia solo el interior: formas con `fill` de la paleta, sin `stroke-width` propio.
3. Añádela a `mapa.json` (en `typy` si es un tipo de `BASICS`, en `produkty` con su clave `demo-NNN` o la clave definitiva del producto).
4. Añade una `<figure>` en `vista-previa.html`, ábrela y comprueba el dibujo a 64 px: si a ese tamaño no se reconoce, simplifica (menos piezas, símbolo más grande).

## Uso en la web

```html
<img src="/ilustraciones/mleko-1-5.svg" alt="" width="96" height="96" loading="lazy">
```

Son decorativas: el nombre del producto ya está en el texto, así que `alt=""`.
