# Guía del autor: Guides et actualités

Los artículos son archivos Markdown en `poradniki/articulos/` (la carpeta conserva su nombre interno; en la web la sección vive en `guides/`). Las imágenes van en `poradniki/img/` y se publican en `guides/img/`. Todo lo demás (páginas, categorías, temas, RSS, sitemap, JSON-LD) se genera solo. Ahora mismo no hay ningún artículo.

## Escribir un artículo en 5 pasos

1. Crea un archivo en `poradniki/articulos/` (p. ej. `mon-article.md`).
2. Rellena el frontmatter (ver abajo) y escribe el texto en francés con Markdown (`##` para secciones, `###` subsecciones; el título ya es el h1).
3. Opcional: imagen en `poradniki/img/` y `imagen:` + `imagen_alt:`; bloques de datos con `{{prix lait-demi-ecreme}}`.
4. Vista previa de borradores: `PORADNIKI_BORRADORES=1 node server.mjs` y abre `/guides/`. Con `borrador: true` el artículo NO se publica.
5. Cambia a `borrador: false`, ejecuta `node test-poradniki.mjs`, haz commit y push a `main`.

Ejemplo de frontmatter:

```
---
titulo: "Où acheter le lait le moins cher ?"
fecha: 2027-01-15
categoria: ou-moins-cher
resumen: "Nous comparons le prix du lait demi-écrémé dans les enseignes françaises, avec les données de notre catalogue."
etiquetas: [lait, prix]
borrador: true
---
```

## Frontmatter

| clave | obligatoria | notas |
| --- | --- | --- |
| `titulo` | sí | título SEO final (con « \| On achète quoi ?») máx. 60 caracteres; si no cabe, usa `meta_titulo` |
| `slug` | no | por defecto sale del título; solo minúsculas, cifras y guiones |
| `fecha` | sí | AAAA-MM-DD; una fecha futura = programado (se publica en el primer build desde ese día) |
| `actualizado` | no | fecha de última revisión |
| `categoria` | sí | `actualites`, `enseignes`, `ou-moins-cher`, `conseils-achat`, `economie-en-bref` (editable en `CATEGORIAS` de `poradniki.mjs`) |
| `resumen` | sí | 50-160 caracteres (descripción SEO) |
| `autor`, `etiquetas`, `imagen`, `imagen_alt`, `destacado`, `indice`, `borrador` | no | `indice: true/false` fuerza o quita el índice automático |
| `productos`, `categorias`, `cadenas` | no | enlaces «Voir sur le site»: slugs de `prix/`, de categorías de `produits/` y nombres de cadenas |

Un error en un artículo publicado detiene el build con un mensaje claro; en un borrador solo avisa.

## Markdown y bloques

Admite encabezados, listas, tablas, citas, negrita/cursiva, enlaces e imágenes locales (`![alt](photo.jpg "légende")`). El HTML se escapa. Enlaces internos: `[txt](prix/lait-demi-ecreme/)`; a otro artículo: `[txt](art:slug)`. Comentarios: `<!-- ... -->`.

Bloques de datos vivos (una línea sola, se rellenan al generar con `katalog.json`): `{{prix slug}}`, `{{prix slug1 slug2}}`, `{{classement}}` o `{{classement slug1 slug2}}`, `{{promotions Lidl 8}}`, `{{moins-cher Lidl 8}}`. Los nombres de cadena con espacios van entre comillas: `{{promotions "Nom de l'enseigne" 5}}`.
