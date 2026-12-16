# Lector de datos (por hacer)

Aquí irán los lectores de precios de cada cadena francesa. Todavía no hay ninguno: la web se genera con el catálogo vacío.

Lo que tienen que producir es `katalog/katalog.json`, con este formato (precios en céntimos de euro):

```json
{
  "fecha": "AAAA-MM-DD",
  "cadenas": [{ "n": "Nombre de la enseigne" }],
  "cats": [{ "s": "slug-categoria", "n": "Nom de la catégorie", "subs": [{ "s": "slug-sub", "n": "Nom de la sous-catégorie" }] }],
  "productos": [
    ["Nombre del producto", "Tamaño o marca", 0, 0, "kg|l|piece",
     { "0": [precio, precioPorUnidad, precioAntes, "url"] },
     "id", "ean", "url de la foto"]
  ],
  "marki": [{ "slug": "…", "nombre": "…", "unidad": "kg|l|piece", "cadenas": { "0": [precioPorUnidad, "nombre", precio, 1] } }],
  "basicos": [{ "slug": "…", "nombre": "…", "gen": "du lait…", "unidad": "kg|l|piece", "cadenas": { "0": [precioPorUnidad, "nombre", precio, propia] }, "top": [] }]
}
```

- En `productos`, los dos números tras el tamaño son el índice de categoría y de subcategoría en `cats`; las claves del objeto de precios son índices de `cadenas`. `precioAntes` es el precio habitual (si es mayor que el precio, hay promoción).
- `marki` son las marcas de distribuidor comparables (página `prix/marques-distributeur/`).
- `basicos` son los productos básicos de `BASICS` (`sections-data.mjs`); `propia` es 1 si la oferta más barata es de marca de distribuidor.
- Los datos crudos de las cadenas se guardan en `lector/datos/`, que no entra en el repositorio (`.gitignore`).
- Al leer, hay que seguir `PAUTAS.md` (nombres, tamaños, precios y emparejado).
