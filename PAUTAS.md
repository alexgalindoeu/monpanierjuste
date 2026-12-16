# Pautas de presentación de On achète quoi ?

Todo lo que se publica sigue estas reglas, venga de la fuente que venga. Si una fuente no las cumple,
se corrige en el lector de datos (`lector/`) antes de escribir `katalog/katalog.json`, nunca a mano en la web.

## Nombres de producto
- Formato: **«Marca Nombre del producto, variante»**. La marca, una sola vez y delante.
- Sin MAYÚSCULAS completas: se escriben como en un texto francés normal («Lait demi-écrémé UHT», no «LAIT DEMI-ÉCRÉMÉ UHT»).
  Solo van en mayúsculas las siglas cortas (UHT, AOP, IGP, BIO, XXL) y las marcas que se escriben así.
- Con sus acentos y ligaduras: «crème», «œufs», «pâtes».
- **El tamaño no va en el nombre**: tiene su propio campo. Se quita del nombre «1 l», «500g», «x10», «lot de 6»…
  El calibre de los huevos (M, L) y similares sí se queda como variante.
- Sin códigos internos, sin símbolos sueltos (`*`, `#`, `|`, `-` al principio o al final), sin dobles espacios
  y sin repeticiones («Yaourt yaourt»).
- Decimales con coma: «1,5 l», «3,5 %».

## Tamaños
- Un único formato: `500 g`, `1 kg`, `1,5 kg`, `33 cl`, `1 l`, `1,5 l`, `10 pièces`, packs `6 × 33 cl`.
- Por debajo de 1 kg o 1 l, en g o cl/ml; desde 1 kg o 1 l, en kg o l.
- Productos a peso (fruta, carne al corte): tamaño `env. 1 kg` y comparación siempre por kg.

## Precios
- `12,99 €` (coma decimal, espacio sin salto antes de «€»); porcentajes `−20 %` con espacio sin salto.
- El precio por unidad lo calculamos nosotros (precio / tamaño del producto), nunca se copia de la fuente:
  `€/kg`, `€/l` y `€/pièce` («au kilo», «au litre», «à la pièce»).
- Promoción solo si es de la propia cadena y para cualquiera: nunca las de las plataformas de reparto ni las condicionadas
  (varias unidades, tarjeta de fidelidad o app).

## Emparejar y clasificar
- Un producto solo se une con otro si es **el mismo artículo**: misma marca, misma variante y mismo tamaño.
  Si el EAN coincide pero el nombre o el tamaño no, no se unen.
- Cada producto, en su categoría real: nada de œufs en chocolat en «Œufs» ni productos de limpieza en hygiène.

## Diseño
- Colores: verde #103e35, marfil #faf8ef y amarillo #ffca3b. Tipografías: Archivo, Public Sans e IBM Plex Mono.
  Sin degradados, solo modo claro y accesible (contraste AA, objetivos táctiles de 44 px como mínimo).
- El mismo componente se ve igual en todas las páginas: tarjetas de producto, logos de cadena, precios y botones.
- En móvil (≤600 px) se puede cambiar el formato respecto al ordenador para que sea más claro, sin desplazamiento lateral.
- Textos en francés natural y correcto: tipografía francesa (espacio sin salto antes de `:` `;` `?` `!` y dentro de « »),
  plural a partir de 2 («1 produit», «0 produit», «2 produits») y preposición de lugar con `lokal()` («chez Lidl»).
