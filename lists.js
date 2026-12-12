// Las listas privadas permanecen en el navegador hasta solicitar el enlace.
const shoppingBag = (() => {
  const key = 'lista-v1-' + countryIndex;
  const preview=!!document.querySelector("meta[name=preview]");
  const param = preview ? "" : new URL(location.href).searchParams.get('list') || '';
  let token = /^[a-f0-9]{32}$/i.test(param) ? param : '';
  let items = {}, working = false, status = '', copied = false;
  const pending = new Map();
  if (!token) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      products.forEach((_, i) => {
        if (Number.isInteger(saved[i]) && saved[i] > 0 && saved[i] < 100) items[i] = saved[i];
      });
    } catch {}
  }
  const quantity = i => items[i] || 0;
  const link = () => {
    const url = new URL(location.href);
    url.search = '?list=' + token;
    url.hash = '';
    return url.href;
  };
  const refresh = () => {
    render();
    const panel = document.querySelector('dialog[open] article .basket-panel');
    if (panel) {
      const focus = panel.querySelector(':focus')?.dataset.focus;
      panel.innerHTML = content();
      if (focus) panel.querySelector('[data-focus="' + focus + '"]')?.focus({preventScroll:true});
    }
  };
  function change(i, delta) {
    if (!products[i] || !Number.isInteger(delta)) return;
    const amount = Math.max(0, Math.min(99, quantity(i) + delta));
    if (amount) items[i] = amount;
    else { delete items[i];checked.delete(i); }
    if (token) {
      pending.set(String(i), amount);
      sync();
    } else {
      try { localStorage.setItem(key, JSON.stringify(items)); } catch {}
    }
    refresh();
  }
  async function request(data) {
    const response = await fetch('/api/list/' + token, {
      method: data ? 'PUT' : 'GET', cache: 'no-store',
      headers: data ? {'Content-Type':'application/json'} : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  async function sync() {
    if (!token || working) return;
    working = true;
    const oldStatus = status;
    let updated = false, failed = false;
    try {
      const remote = await request();
      // Releer primero permite conservar cambios ajenos sobre otros productos.
      if (pending.size) {
        const batch = new Map(pending);
        for (const [id, n] of batch) {
          if (n) remote[id] = n;
          else delete remote[id];
        }
        await request(remote);
        for (const [id, n] of batch) if (pending.get(id) === n) pending.delete(id);
      }
      if (!pending.size && JSON.stringify(items) !== JSON.stringify(remote)) {
        items = remote;
        updated = true;
      }
      status = '';
    } catch {
      failed = true;
      status = t('Synchronisation interrompue. Nouvelle tentative automatique.', 'Brak synchronizacji. Ponowimy próbę automatycznie.');
    } finally {
      working = false;
      if (updated || oldStatus !== status) refresh();
      if (!failed && pending.size) sync();
    }
  }
  async function share() {
    if (!token) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
      Object.entries(items).forEach(([id,n]) => pending.set(id,n));
      status = t('Enregistrement…','Zapisywanie…');
      refresh();
      await sync();
    }
    if (status || pending.size) return;
    history.replaceState(null, '', link());
    try {
      await navigator.clipboard.writeText(link());
      copied = true;
    } catch { copied = false; }
    refresh();
    if (!copied) document.querySelector('.basket-panel input')?.select();
  }
  const checked=new Set()
  function tick(i){
    if(checked.has(i))checked.delete(i);else checked.add(i);
    refresh()
  }
  function content() {
    const ids = Object.keys(items).map(Number).sort((a,b)=>products[a][3]-products[b][3]||nameOf(a).localeCompare(nameOf(b)));
    const totals = stores.map((store, j) => ({
      store, cost: ids.reduce((sum,i) => sum + price(i,j)*quantity(i), 0)
    })).sort((a,b) => a.cost - b.cost);
    const lines = ids.map(i => {
      const p = products[i], label = p[countryIndex];
      return `<div class="bag-row"><input type="checkbox" data-focus="tick${i}" aria-label="${label}" ${checked.has(i)?"checked":""} onchange="shoppingBag.tick(${i})"><div class="bag-label" style="flex:1">${label}
        <div class="bag-sub">${p[2]} ${String(p[4]).replace('.',',')} ${p[5] === 'u' ? t('unités','szt.') : p[5]}</div></div>
        <button data-focus="minus${i}" aria-label="${t('Retirer','Odejmij')} ${label}" onclick="change(${i},-1)">−</button>
        <b>${quantity(i)}</b><button data-focus="plus${i}" aria-label="${t('Ajouter','Dodaj')} ${label}" onclick="change(${i},1)" ${quantity(i)===99?'disabled':''}>+</button></div>`;
    }).join('');
    const onlyLocal=preview?t("Aperçu · Liste enregistrée sur cet appareil.","Podgląd · Lista zapisana na tym urządzeniu."):"";
    return `<h2>${t('Ma liste de courses','Moja lista zakupów')}</h2>
      ${ids.length ? `<p>${ids.filter(i=>checked.has(i)).length} / ${ids.length} · ${t("Articles cochés sur cet appareil","Zaznaczone na tym urządzeniu")}</p>`+lines + '<h3>'+t('Total par enseigne','Suma w każdym sklepie')+'</h3>' +
        totals.map(({store,cost},j)=>`<div class="bag-total ${j===0?'bag-best':''}"><span>${store}</span><b>${money(cost)}</b></div>`).join('')
        : '<p>'+t('Votre liste est vide. Ajoutez des produits du catalogue.','Lista jest pusta. Dodaj produkty z katalogu.')+'</p>'}
      <p class="bag-sub" role="status">${onlyLocal || status || (token ? t('Toute personne ayant le lien peut modifier cette liste sur ce serveur local.', 'Każdy z linkiem może edytować listę na tym lokalnym serwerze.') : t('Liste privée sur cet appareil. Le partage crée une copie modifiable sur le serveur local.', 'Prywatna lista na tym urządzeniu. Udostępnienie tworzy edytowalną kopię na serwerze lokalnym.'))}</p>
      ${token && !status ? `<input readonly aria-label="URL" value="${link()}" onclick="this.select()">` : ''}
      <button ${preview?"hidden":""} class="bag-share" onclick="shoppingBag.share()" ${status?'disabled':''}>${token ? (copied ? t('Lien copié ✓','Skopiowano link ✓') : t('Copier le lien','Kopiuj link')) : t('Partager ma liste','Udostępnij listę')}</button>
      ${token ? `<a href="${location.pathname}">${t('Revenir à ma liste privée','Wróć do prywatnej listy')}</a>` : ''}`;
  }
  function show() {
    modal(`<style>
      article .basket-panel{color:#103e35;text-align:left;font-size:15px}
      .basket-panel .bag-row,.basket-panel .bag-total{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #103e3520}
      .basket-panel .bag-row button{background:#faf8ef;color:#103e35;border:1px solid #103e3530;font-size:20px;border-radius:50%;width:34px;height:34px;padding:0;cursor:pointer}
      .basket-panel .bag-best,.basket-panel button.bag-share{padding:12px;background:#103e35;color:#faf8ef;border:0;border-radius:10px}
      .basket-panel .bag-sub{font-size:13px;line-height:1.5;color:#48655a}
      .basket-panel button.bag-share,.basket-panel input{display:block;width:100%;margin:12px 0;font:inherit;cursor:pointer}
      .basket-panel input{background:#faf8ef;border-radius:8px;border:1px solid #103e3520;padding:10px;box-sizing:border-box}
      .basket-panel button:disabled{opacity:.55}
      .basket-panel a{font-size:14px;color:inherit;text-decoration:underline}
    </style><section class="basket-panel">${content()}</section>`);
  }
  setInterval(() => { if (!document.hidden) sync(); }, 3000);
  if (token) sync();
  return {quantity,change,show,share,tick};
})();
function showBag() { shoppingBag.show(); }
function quantity(i) { return shoppingBag.quantity(i); }
function change(i,delta) { shoppingBag.change(i,delta); }
render();
