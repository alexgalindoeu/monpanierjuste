# Pendiente (rama mejoras-2026-12)

Estado: los cuatro bloques están hechos y subidos (diseño, marcas de distribuidor, fichas ricas con Open Food Facts, índice del panier y réduflation). Las pruebas rápidas y la build completa (`node test-pages.mjs`) pasan.

Por dónde seguir:
- **Open Food Facts**: solo hay 100 EAN de 6262 en `katalog/off.json`. Completar con el workflow manual «Composición desde Open Food Facts» (`off.yml`) **en esta rama** (hace commit en la rama elegida, no publica la web). Hay que lanzarlo unas tres veces, 3000 EAN cada vez. OFF frena tras unas 50 peticiones seguidas: el script reintenta con espera y se puede retomar. Solo composición: ni productos ni fotos de OFF.
- **Historial**: ejecutar `node historial.mjs` después de cada actualización de `katalog/katalog.json` (una foto por mes). Con dos meses o más aparecen el gráfico de las fichas, el índice del panier y la réduflation, y estas dos páginas dejan de llevar noindex.
- **Réduflation**: la cantidad se deduce de precio ÷ precio por unidad. Si una enseigne redondea el precio por unidad, puede salir algún falso positivo (en una simulación salió 1 entre 42 000). Si molesta, subir el umbral o comparar también con el formato del nombre.
- **Marcas de distribuidor**: Carrefour, Intermarché y U están definidos en `marques.mjs`, pero sin precios en el catálogo. Lidl solo coincide en un tipo de producto. Las listas de marcas y tipos se pueden ampliar.
- **Rebranding «Etiqueta»** (encargo de la sesión de diseño): no está empezado en esta rama. Me tocan la sección 1, puntos 1–4 (variables --color-*, colores sueltos, fuentes, logo y favicon), y las zonas 7–12 (og:image, ilustraciones, guías, pie, cookies y foco). Guía: `C:\Users\Alex\Proyectos\rebranding-supermercados\APLICAR-ETIQUETA.md`. La sesión de diseño fusionará aparte su rama `etiqueta-zonas`. Base ya preparada: los colores y las tipografías principales de style.css pasan por variables en `:root`.
- **Build**: en este PC tarda unos 57 min y necesita `--max-old-space-size=6144`, que ya está puesto en `pages.yml`.
- PR borrador: no se abrió porque `gh` no tiene sesión.
