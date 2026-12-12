// Ejemplos calculados al abrir las guías, con los precios del catálogo local.
function showGuides() {
  const link = i => `<button type="button" onclick="detail(${i})">${products[i][countryIndex]} · ${pack(i)} ↗</button>`;
  const unit = (i, n = 1) => money(Math.round(min(i) * n / products[i][4]));
  const guides = [
    [
      t('Comparer deux cafés au kilo', 'Jak porównać ceny kawy na kilogram'),
      t(`Le paquet de ${pack(27)} coûte ${money(min(27))} au meilleur prix. Cela revient à ${unit(27)} le kilo. Pour un paquet de 500 g de café comparable, le seuil est donc de ${unit(27, .5)}. En dessous, le grand format est plus intéressant.`,
        `Najniższa cena opakowania ${pack(27)} to ${money(min(27))}, czyli ${unit(27)} za kilogram. Jeśli podobna kawa w opakowaniu 500 g kosztuje mniej niż ${unit(27, .5)}, większe opakowanie bardziej się opłaca.`),
      [27]
    ],
    [
      t('Combien coûte une lessive ?', 'Ile kosztuje jedno pranie?'),
      t(`À ${money(min(36))} les ${products[36][4]} capsules, un lavage avec une capsule coûte environ ${unit(36)}. Si le dosage recommandé pour votre machine est de deux capsules, comptez ${unit(36, 2)}. Vérifiez le dosage avant de comparer deux marques.`,
        `Opakowanie ${products[36][4]} kapsułek kosztuje od ${money(min(36))}. Przy jednej kapsułce za pranie zapłacisz około ${unit(36)}, a przy dwóch około ${unit(36, 2)}. Przed porównaniem marek sprawdź zalecaną dawkę dla swojej pralki.`),
      [36]
    ],
    [
      t('Prévoir un petit-déjeuner pour quatre', 'Śniadanie dla czterech osób'),
      t(`Pour quatre bols, prévoyez 200 g de flocons et 800 ml de lait. Les portions reviennent à environ ${money(Math.round(min(22)*.2/products[22][4] + min(0)*.8/products[0][4]))}. Si vous achetez les deux emballages entiers à leurs meilleurs prix respectifs, il faut prévoir ${money(min(22)+min(0))}. Ces prix peuvent venir de deux magasins différents.`,
        `Na cztery porcje owsianki potrzeba 200 g płatków i 800 ml mleka. Zużyte składniki kosztują łącznie około ${money(Math.round(min(22)*.2/products[22][4] + min(0)*.8/products[0][4]))}. Za dwa pełne opakowania w najniższych cenach zapłacisz ${money(min(22)+min(0))}. Każdy z produktów może być najtańszy w innym sklepie.`),
      [22,0]
    ]
  ];
  modal(`<style>
    article .guide-book{color:#103e35;text-align:left}
    .guide-book section{padding:16px 0;border-top:1px solid #103e3530}
    .guide-book h3{margin:0;font-size:19px;line-height:1.3}
    .guide-book p{font-size:15px;line-height:1.55;margin:9px 0;color:#3e574f}
    .guide-book button{background:#faf8ef;color:#103e35;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:9px 12px;border:1px solid #103e3530;border-radius:12px;margin:4px 5px 0 0}
    .guide-book button:hover{background:#103e35;color:#faf8ef}
  </style><div class="guide-book"><h2>${t('Guides pratiques','Poradniki zakupowe')}</h2>
    <p>${t('Exemples calculés avec les prix fictifs du catalogue.', 'Przykłady obliczone na podstawie fikcyjnych cen z katalogu.')}</p>
    ${guides.map(([title,text,ids])=>`<section><h3>${title}</h3><p>${text}</p>${ids.map(link).join('')}</section>`).join('')}
  </div>`);
}
