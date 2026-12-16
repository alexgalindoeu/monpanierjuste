// Ilustraciones genéricas propias (carpeta ilustraciones/, mapa en ilustraciones/mapa.json).
// Búsqueda: producto → tipo → categoría → general.
import { readFileSync } from 'node:fs'
const mapa = JSON.parse(readFileSync(new URL('./ilustraciones/mapa.json', import.meta.url), 'utf8'))
export function ilustracion({ producto, tipo, categoria } = {}) {
  return mapa.produkty?.[producto] || mapa.typy?.[tipo] || mapa.kategorie?.[categoria] || mapa.domyslna
}
export const imgIlustracion = (home, datos, size = 112) =>
  `<img class="product-art" src="${home}ilustraciones/${ilustracion(datos)}" width="${size}" height="${size}" alt="">`
