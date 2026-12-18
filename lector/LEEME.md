# Catálogo francés

La base derivada de [Open Prices](https://huggingface.co/datasets/openfoodfacts/open-prices) y [Open Food Facts](https://world.openfoodfacts.org/) en katalog/katalog.json se redistribuye bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Fotografías enlazadas de colaboradores de Open Food Facts bajo CC BY-SA 3.0. Ubicaciones © colaboradores de OpenStreetMap. Departamentos y códigos postales de [Découpage administratif](https://geo.api.gouv.fr/), cartografía simplificada de [France GeoJSON](https://france-geojson.gregoiredavid.fr/).

## Actualización

Desde la raíz, con Python, DuckDB y Node 24 instalados, en PowerShell

```powershell
$dir = New-Item -ItemType Directory -Path (Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
curl.exe -fLsS https://huggingface.co/datasets/openfoodfacts/open-prices/resolve/main/prices.parquet -o "$dir/prices.parquet"
python lector/export.py "$dir/prices.parquet" "$dir/prices.jsonl"
node lector/importer.mjs "$dir/prices.jsonl"
node test-buscador.mjs
node test-poradniki.mjs
node test-pages.mjs
```

Antes de publicar, revisar variaciones de cobertura, fecha, formatos y precios extremos. No subir el volcado ni el JSONL. La lista blanca acepta nombres normalizados de enseñas y deja fuera comercios sin identificar. No se descargan páginas de tiendas ni se publican datos de colaboradores.

El importador conserva una observación por EAN y establecimiento en una ventana de 30 días. Desempata por identificador de establecimiento y luego por registro más reciente del fichero. No garantiza disponibilidad ni cubre todas las tiendas. Las categorías proceden de reglas léxicas, sin verificación manual de cada producto. Los importes se expresan en céntimos. Cada oferta almacena precio, precio unitario si se conoce, dos campos reservados, fecha, localidad, identificador de establecimiento, identificador de observación y departamento. La columna 9 conserva los pares de enseña y oferta por establecimiento. La máscara del buscador admite hasta 256 enseñas. No se deben aumentar sin adaptar el índice y sus pruebas.

Los registros CATEGORY sin EAN se guardan por establecimiento, categoría y unidad de venta (un kilogramo o una pieza). No se emparejan entre establecimientos.

## Tarifas oficiales

El lector officiels.py procesa copias locales de páginas públicas concretas guardadas como aldi.html, aldic.html, picard.html, lidl.html y leclercc.html. Recibe el directorio y la fecha real de consulta. No descarga páginas, no recorre catálogos ni elude restricciones. Tras verificar la salida direct.json, se copia a lector/officiels.json antes de importar. El importador omite ofertas caducadas y consultas de más de 30 días. Las fichas web se identifican con el código de la enseña, no se asignan a un establecimiento ni se cotejan por similitud de título. La fecha indica cuándo se leyó la página, no la fecha de entrada en vigor. No hay actualización automática.

Para las comparaciones de básicos, familles.mjs contiene la selección de códigos de barras. Se calcula el mínimo por unidad de cada familia para cada cadena por separado. Las observaciones con descuentos se excluyen de la cesta y solo se muestran en el histórico de rebajas si hay precio anterior y de venta. Las enseñas se agrupan por cadena, conservando el formato en la ficha de cada establecimiento.
