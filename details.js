/* Fichas de demostración. Las series se calculan con la misma función que la cesta. */
function isFavorite(i) {
  return detailFavorites().has(i);
}
function detailFavorites() {
  const key = 'market-favorites-v1-' + countryIndex;
  if (!detailFavorites[key]) {
    try {
      detailFavorites[key] = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
    } catch {
      detailFavorites[key] = new Set();
    }
  }
  return detailFavorites[key];
}
function detailToggleFavorite(i) {
  const pins = detailFavorites();
  if (pins.has(i)) pins.delete(i);
  else pins.add(i);
  try {
    localStorage.setItem('market-favorites-v1-' + countryIndex, JSON.stringify([...pins]));
  } catch { /* En modo privado se mantienen en memoria. */ }
  render();
  detail(i, true);
}
function detailAdjust(i, delta) {
  change(i, delta);
  detail(i, true);
}
function detailLabel(i) {
  const milk = t('Lait', 'Mleko');
  const cold = t('Au réfrigérateur', 'W lodówce');
  const dry = t('Au sec, à l’abri de la lumière', 'W suchym, zacienionym miejscu');
  const unknown = t('Non renseigné', 'Brak danych');
  const records = [
    [t('Lait demi-écrémé', 'Mleko częściowo odtłuszczone'), milk, t('Au frais après ouverture', 'Po otwarciu w lodówce'), 46, '3,3', '4,8', '1,5'],
    [t('Œufs de poule', 'Jaja kurze'), t('Œufs', 'Jaja'), cold, 143, '12,6', '0,7', '9,5'],
    [t('Semoule de blé dur, eau', 'Semolina z pszenicy durum, woda'), t('Blé (gluten)', 'Pszenica (gluten)'), dry, 356, '12,5', '72', '1,5'],
    [t('Huile d’olive vierge extra', 'Oliwa z oliwek extra virgin'), unknown, dry, 824, '0', '0', '91,6'],
    [t('Crème de lait', 'Śmietanka'), milk, cold, 744, '0,7', '0,6', '82'],
    [t('Tomates', 'Pomidory'), unknown, t('À température ambiante', 'W temperaturze pokojowej'), 18, '0,9', '3,9', '0,2']
  ];
  const label = records[i];
  const title = t('Composition et conservation', 'Skład i przechowywanie');
  if (!label) return `<p class="pd-muted">${title} · ${t('Informations indisponibles', 'Brak danych')}</p>`;
  const [ingredients, allergens, storage, kcal, protein, carbs, fat] = label;
  return `<details style="margin:14px 0"><summary style="cursor:pointer;font-weight:700">${title} · ${t('Simulation', 'Symulacja')}</summary>
    <p class="pd-muted">${t('Exemple fictif. Pour les allergènes et la conservation, vérifiez toujours l’étiquette réelle.', 'Dane fikcyjne. Alergeny i sposób przechowywania zawsze sprawdzaj na rzeczywistej etykiecie.')}</p>
    <p><b>${t('Ingrédients','Składniki')}</b> · ${ingredients}<br>
    <b>${t('Allergènes','Alergeny')}</b> · ${allergens}<br>
    <b>${t('Conservation','Przechowywanie')}</b> · ${storage}</p>
    <b>${t('Valeurs nutritionnelles pour','Wartość odżywcza na')} 100 ${products[i][5]==='l'?'ml':'g'}</b>
    <p>${kcal} kcal · ${t('Protéines','Białko')} ${protein} g · ${t('Glucides','Węglowodany')} ${carbs} g · ${t('Lipides','Tłuszcz')} ${fat} g</p>
  </details>`;
}
function detail(i, preserveScroll = false) {
  const product = products[i];
  if (!product) return;
  const dialog = document.querySelector('dialog');
  const top = preserveScroll ? dialog.scrollTop : 0;
  const focusName = preserveScroll ? document.activeElement?.dataset?.pdAction : '';
  const row = stores.map((name,j) => ({name, cost:price(i,j)})).sort((a,b)=>a.cost-b.cost);
  const minimum = n => Math.min(...stores.map((_,j)=>price(n,j)));
  const unit = product[5] === 'u' ? t('pièce','szt.') : product[5].toUpperCase() === 'L' ? 'L' : 'kg';
  const history = Array.from({length:8},(_,k)=>Math.min(...stores.map((_,j)=>price(i,j,7-k))));
  const min = Math.min(...history), max = Math.max(...history);
  const delta = history[7]-history[6];
  const coords = history.map((v,k)=>[16+54*k, max===min ? 40 : 64-48*(v-min)/(max-min)]);
  const points = coords.map(([x,y])=>x+','+y).join(' ');
  const signature = p => [p[0],p[1],p[2],p[3],p[5]].join('|');
  const related = products.map((p,n)=>n).filter(n=>n!==i && signature(products[n])===signature(product) && products[n][4]!==product[4])
    .sort((a,b)=>minimum(a)/products[a][4]-minimum(b)/products[b][4]).slice(0,3);
  const gap = row[row.length-1].cost-row[0].cost;
  const q = quantity(i);
  const starred = isFavorite(i);
  const add = t('Ajouter au panier','Dodaj do koszyka');
  const week = k => k===7 ? t('Actuel','Teraz') : t('S','T')+'−'+(7-k);
  modal(`
    <style>
    article .pd{color:#103e35;text-align:left;font-size:14px;line-height:1.35;font-variant-numeric:tabular-nums}
    article .pd *{box-sizing:border-box}
    article .pd button{font:inherit;border:0;color:inherit;cursor:pointer;background:transparent;padding:0;line-height:1.3}
    article .pd button:focus-visible{outline:3px solid #a48d37;outline-offset:2px}
    article .pd .pd-flex{display:flex;align-items:center;justify-content:space-between;gap:10px}
    article .pd .pd-head{justify-content:flex-start;padding-right:32px;margin:6px 0 16px}
    article .pd .pd-emoji{font-size:36px;background:#faf8ef;padding:8px;border-radius:16px}
    article .pd .pd-title{font-size:22px;font-weight:800;letter-spacing:-.6px;line-height:1.1;margin-bottom:5px}
    article .pd .pd-muted{color:#526860;font-size:12px}
    article .pd .pd-buy{display:flex;gap:8px;margin:12px 0}
    article .pd .pd-count,article .pd .pd-add{background:#103e35;color:white;border-radius:12px;font-weight:700;flex:1;min-height:44px}
    article .pd .pd-count button{width:44px;font-size:22px;height:44px}
    article .pd .pd-star{border:1px solid #d5dfd9;border-radius:12px;width:48px;font-size:23px}
    article .pd .pd-star[aria-pressed=true]{background:#e2f1e0}
    article .pd table{border-collapse:separate;border-spacing:0;width:100%;margin:16px 0 0;font:inherit}
    article .pd td,article .pd th{padding:7px 8px;text-align:right;font-size:13px;border:0;white-space:nowrap}
    article .pd th{font-size:11px;color:#526860;font-weight:600;white-space:normal}
    article .pd td:first-child,article .pd th:first-child{text-align:left;white-space:normal;border-radius:8px 0 0 8px;overflow-wrap:anywhere}
    article .pd td:last-child{border-radius:0 8px 8px 0;font-weight:750}
    article .pd .pd-best td{background:#e2f1e0;font-weight:bold}
    article .pd .pd-chart{margin:16px 0;padding:14px;border-radius:14px;background:#faf8ef}
    article .pd .pd-chart svg{width:100%;display:block;height:auto}
    article .pd .pd-values{display:grid;grid-template-columns:repeat(8,1fr);margin:0 -3%;font-size:clamp(9px,2.4vw,11px);text-align:center}
    article .pd .pd-values span{display:block;color:#526860}
    article .pd .pd-link{border-bottom:1px solid #e8ebe6;width:100%;text-align:left;padding:10px 0}
    article .pd .pd-link:hover{background:#faf8ef}
    article .pd .pd-link b{white-space:nowrap}
    article .pd .pd-link span:nth-child(2){flex:1}
    @media(max-width:420px){article .pd td,article .pd th{padding:6px 4px;font-size:12px}article .pd .pd-title{font-size:19px}article .pd .pd-chart{padding:10px}article .pd .pd-emoji{font-size:26px}}
    </style>
    <div class="pd">
      <div class="pd-flex pd-head"><span class="pd-emoji" aria-hidden="true">${product[8]}</span>
        <div><div class="pd-title" role="heading" aria-level="2">${product[countryIndex]}</div>
        <div class="pd-muted">${product[2] ? product[2]+' · ' : ''}${pack(i)}</div><a style="text-decoration:underline;font-size:14px" href="${productPath(i,countryIndex)}">${t('Fiche à partager','Karta produktu')} ↗</a>${groups.filter(g=>g.ids.includes(i)).map(g=>'<br><a style="text-decoration:underline" href="'+comparisonPath(g,countryIndex)+'">'+t('Comparer les formats','Porównaj opakowania')+' →</a>').join('')}</div>
      </div>
      <div class="pd-muted">${t('Démonstration · Prix et historique simulés','Wersja demonstracyjna · Ceny i historia są symulowane')}</div>
      <table aria-label="${t('Comparatif des prix','Porównanie cen')}">
        <thead><tr><th>${t('Enseigne','Sklep')}</th><th>${t('Prix','Cena')} / ${unit}</th><th>${t('Prix','Cena')}</th></tr></thead>
        <tbody>${row.map(r=>`<tr class="${r.cost===row[0].cost?'pd-best':''}"><td>${r.name}</td><td>${money(Math.round(r.cost/product[4]))}</td><td>${money(r.cost)}</td></tr>`).join('')}</tbody>
      </table>
      <div class="pd-buy">
        ${q ? `<div class="pd-flex pd-count"><button data-pd-action="minus" aria-label="${t('Retirer une unité','Usuń sztukę')}" onclick="detailAdjust(${i},-1)">−</button><span>${q} ${t('au panier','w koszyku')}</span><button data-pd-action="plus" aria-label="${t('Ajouter une unité','Dodaj sztukę')}" onclick="detailAdjust(${i},1)">+</button></div>` : `<button data-pd-action="plus" class="pd-add" onclick="detailAdjust(${i},1)">+ ${add}</button>`}
        <button data-pd-action="fav" class="pd-star" title="${t('Favoris','Ulubione')}" aria-label="${t('Favoris','Ulubione')}" aria-pressed="${starred}" onclick="detailToggleFavorite(${i})">${starred?'♥':'♡'}</button>
      </div>
      <div class="pd-chart">
        <div class="pd-flex"><b>${t('Prix le plus bas sur 8 semaines','Najniższa cena przez 8 tygodni')}</b><strong style="white-space:nowrap">${delta>0?'+':delta<0?'−':''}${money(Math.abs(delta))}</strong></div>
        <div class="pd-muted">${t('Écart par rapport à la semaine dernière','Zmiana względem poprzedniego tygodnia')}</div>
        <svg viewBox="0 0 410 80" aria-hidden="true">
        <polygon points="16,78 ${points} 394,78" fill="#dbe9d8"/>
        <polyline points="${points}" stroke="#103e35" stroke-width="2.5" stroke-linejoin="round" fill="none"/>
        ${coords.map(([x,y],k)=>`<circle cx="${x}" cy="${y}" r="${k===7?5:3.6}" fill="${k===7?'#103e35':'#fff'}" stroke="#103e35" stroke-width="2"/>`).join('')}</svg>
        <div class="pd-values">${history.map((v,k)=>`<div><b>${(v/100).toFixed(2).replace('.',',')}</b><span>${week(k)}</span></div>`).join('')}</div>
      </div>
      <b>${t('Radar des économies','Radar oszczędności')}</b>
      <p>${pack(i)} · ${row[0].name} · ${money(Math.round(row[0].cost/product[4]))}/${unit}<br>
      ${gap ? t('Économie par rapport au prix le plus élevé','Oszczędność względem najwyższej ceny')+' · '+money(gap) : t('Prix identique partout','Taka sama cena we wszystkich sklepach')}</p>
      ${related.length ? related.map(n=>`<button class="pd-flex pd-link" onclick="detail(${n})"><span>${pack(n)}</span><b>${money(Math.round(minimum(n)/products[n][4]))}/${unit} ›</b></button>`).join('') : `<div class="pd-muted">${t('Aucun autre format comparable.','Brak innych porównywalnych opakowań.')}</div>`}
      ${detailLabel(i)}
    </div>`);
  dialog.scrollTop = top;
  if (focusName) (dialog.querySelector('[data-pd-action="'+focusName+'"]') || dialog.querySelector('.pd-add'))?.focus({preventScroll:true});
}
