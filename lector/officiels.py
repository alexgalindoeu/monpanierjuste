"""Lee exclusivamente las páginas públicas guardadas. No navega ni consulta APIs."""
from pathlib import Path
import html,json,re,sys
from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime,timezone
root=Path(sys.argv[1])
date=sys.argv[2]
instant=datetime.fromisoformat(date+'T12:00:00+01:00').timestamp()
offers={}
conflicts=set()
def page(name):
 return (root/(name+'.html')).read_text('utf8')
def norm(s):return re.sub(r'\s+',' ',html.unescape(s)).strip()
def add(chain,sku,name,price,pack,url,origin,unit=0,measure='',until='',note='',image=''):
 name=norm(name)
 if not name or not 0<float(price)<200 or not url.startswith('https://www.') or '<' in name or '>' in name:return
 if name.isupper():name=name.capitalize()
 # Comparar el total del lote con la tarifa anunciada antes de redondear.
 size=re.search(r'(?:(\d+)\s*[x\u00d7]\s*)?(\d+(?:[.,]\d+)?)\s*(ml|cl|l|kg|g|pièces)$',norm(pack),re.I)
 if not size:return
 suffix=size[3].lower()
 if measure!=('piece' if suffix=='pièces' else 'kg' if suffix in ('g','kg') else 'l'):return
 quantity=Decimal(size[2].replace(',','.'))*int(size[1] or 1)/{'ml':1000,'cl':100,'g':1000}.get(suffix,1)
 cents=Decimal(str(price))*100
 if quantity<=0 or cents!=int(cents):return
 rate=cents/quantity
 if abs(rate-Decimal(str(unit))*100)>1:return
 key=chain.lower()+'-'+str(sku)
 if key in conflicts:return
 if key in offers and (offers[key]['price']!=int(cents) or offers[key]['measure']!=measure or offers[key]['unit']!=int(rate.to_integral_value(rounding=ROUND_HALF_UP))):
  conflicts.add(key)
  del offers[key]
  return
 offers[key]=dict(chain=chain,sku=key,name=name,price=int(cents),pack=norm(pack),url=url,origin=origin,date=date,unit=int(rate.to_integral_value(rounding=ROUND_HALF_UP)),measure=measure,until=until,note=note,image=html.unescape(image))
def field(s,tag):
 m=re.search('data-testid="'+tag+'">(.+?)</',s,re.S)
 return norm(re.sub(r'<[^>]+>','',m[1])) if m else ''
def aldi(s,url,name,sku,href):
 until=''
 label=re.search(r'data-testid="flag-on-image-flag"[^>]*><span>([^<]+)',s)
 if 'data-testid="flag-on-image-flag"' in s and not label:return
 flag=norm(label[1]) if label else ''
 if flag and flag!='Prix baissé':
  period=re.fullmatch(r'(\d\d)\.(\d\d) - (\d\d)\.(\d\d)',flag)
  if not period:return
  d,m,e,n=period.groups()
  year=int(date[:4])
  start=f'{year}-{m}-{d}'
  until=f'{year+int(n<m)}-{n}-{e}'
  if not start<=date<=until:return
 if re.search(r'(?:carte de fidélité|pour \d+ achet|avec l.appli)',s.split('href="')[0],re.I):return
 price=field(s,'tag-current-price-amount')
 pack=field(s,'tag-sales-unit')
 base=field(s,'tag-base-price')
 if not price or not pack or not re.fullmatch(r'\d+[.,]\d{2}',price):return
 m=re.search(r'(KG|L|PIECE)\s*=\s*(\d+[.,]\d+)',base,re.I)
 if not m:return
 photo=re.search(r'(?:<img data-testid="image"[^>]+ src=|property="og:image" content=)"(https://prd.an-pcm.com/[^"]+)"',s)
 price=price.replace(',','.')
 unit=m[2].replace(',','.')
 measure=m[1].lower()
 if measure=='piece':
  eggs=re.search(r'\b(6|12|30) (?:oe|œ)ufs\b',name,re.I)
  if not eggs or pack.lower()!='la boite' or Decimal(unit)!=Decimal(price):return
  pack=eggs[1]+' pièces'
  name=name[:eggs.start()]+'Œufs'+name[eggs.end():]
  unit=Decimal(price)/int(eggs[1])
 if pack.lower()=='le kg' and measure=='kg' and Decimal(price)==Decimal(unit):pack='1 kg'
 add('Aldi',sku,name,price,pack.lower(),href,url,unit,measure,until=until,image=photo[1].split()[0] if photo else '')
url='https://www.aldi.fr/fiches-produits/lait-demi-ecreme-1870.html'
aldi(page('aldi'),url,'Lait demi-écrémé Milsani','1870',url)
def sections():
 yield 'https://www.aldi.fr/produits/produits-laitiers/creme-beurre.html',page('aldic')
 yield 'https://www.aldi.fr/produits/produits-laitiers/lait-oeufs.html',page('aldilait')
 for f in sorted((root/('aldi-'+date)).glob('*.html.json')):
  data=json.loads(f.read_text('utf8'))
  if not data['url'].startswith('https://www.aldi.fr/produits/'):raise ValueError(f)
  yield data['url'],data['html']
for url,source in sections():
 for t in source.split('<div class="product-tile"')[1:]:
  m=re.search('href="(https://www.aldi.fr/fiches-produits/[^"]+?-(\\d+)\\.html)"',t)
  if not m:continue
  brand=field(t,'brand-name').replace('®','').strip()
  name=field(t,'product-name')
  if not name:continue
  if '/hygiene-beaute-bebe/' in url and not name.startswith('LAIT DE CROISSANCE'):continue
  aldi(t,url,(brand.title()+' ' if brand.lower() not in name.lower() else '')+name.capitalize(),m[2],m[1])
url='https://www.picard.fr/rayons/pizzas-et-tartes/pizzas'
for t in page('picard').split('data-gtm="')[1:]:
 try:d=json.loads(html.unescape(t.split('"')[0]))
 except ValueError:continue
 if not isinstance(d,dict) or not d.get('item_id') or d.get('currency')!='EUR':continue
 a=re.search(r'href="(/produits/[^"]+)"[^>]*aria-label="D&eacute;couvrir ([^"]+)"',t)
 if not a or d['item_id'] not in a[1]:continue
 txt=norm(re.sub('<[^>]+>',' ',t.split('data-pid=')[0]))
 prices=re.findall(r'(\d+,\d\d)\s*€',txt)
 if len(prices)<2 or float(prices[0].replace(',','.'))!=d['price']:continue
 unit=re.search(r'(\d+,\d\d)\s*€/kg',txt)
 if not unit:continue
 photo=re.search(r'"(https://www\.picard\.fr/dw/image/[^"]+/'+re.escape(d['item_id'])+r'_[^"]+)"',t)
 add('Picard',d['item_id'],a[2],d['price'],d['item_format'],'https://www.picard.fr'+a[1],url,unit[1].replace(',','.'),'kg',note='Tarif hors carte',image=photo[1].split()[0] if photo else '')
url='https://www.lidl.fr/h/fromages-cremerie-oeufs/h10095761'
s=html.unescape(page('lidl'))
for m in re.finditer(r'\{"ageRestriction":',s):
 try:d=json.JSONDecoder().raw_decode(s,m.start())[0]
 except ValueError:continue
 if d.get('category')!='Food' or d.get('productType')!='RETAIL' or not d.get('canonicalPath','').startswith('/p/') or d.get('storeStartDate',0)>instant:continue
 if len(d.get('regionsPrices',{}))!=1:continue
 x=next(iter(d['regionsPrices'].values())).get('currentPrice',{})
 if x.get('currencyCode')!='EUR' or not x.get('price') or x.get('discount',{}).get('fromNormalPriceForLidlPlus'):continue
 if not (x.get('startDate','')[:10]<=date<=x.get('endDate','')[:10]):continue
 match=re.fullmatch(r'1 (kg|l) = (\d+,\d+)',x.get('basePrice',{}).get('text',''))
 if not match:continue
 add('Lidl',d['productId'],d['fullTitle'],x['price'],x['packaging']['text'],'https://www.lidl.fr'+d['canonicalPath'],url,match[2].replace(',','.'),match[1],x['endDate'][:10],'Prix annoncé en magasin, selon disponibilité',image=d.get('image',''))

url='https://www.e.leclerc/cat/laits-demi-ecremes-marque-repere'
leclerc=html.unescape(page('leclercc'))
photos={m[2]:m[1] for m in re.finditer(r'<img [^>]*src="(https://media\.e\.leclerc/(\d{13})\?[^"]+)"',leclerc)}
for t in leclerc.split('href="/fp/')[1:]:
 path=t.split('"')[0]
 title=re.search(r'data-product-card-title title="([^"]+)"',t)
 if not title:continue
 parts=title[1].split(' - ')
 if len(parts)!=3:continue
 name,pack,brand=parts
 text=norm(re.sub('<[^>]+>',' ',t))
 p=re.search(r'Prix (\d+,\d+)\s*€',text)
 u=re.search(r'(\d+,\d+)\s*€ / Litre',text)
 q=re.fullmatch(r'(?:(\d+) x )?(\d+) (cl|l)',pack)
 if not p or not u or not q:continue
 price=float(p[1].replace(',','.'))
 unit=float(u[1].replace(',','.'))
 litres=int(q[1] or 1)*int(q[2])/(100 if q[3]=='cl' else 1)
 if abs(price/litres-unit)>0.006:continue
 add('E.Leclerc',path.split('-')[-1],name+' '+brand.title(),price,pack,'https://www.e.leclerc/fp/'+path,url,unit,'l',image=photos.get(path.split('-')[-1],''))
from collections import Counter
if not offers:raise ValueError('Aucune offre valide')
print(Counter(o['chain'] for o in offers.values()))
print('Conflictos omitidos:',len(conflicts))
(root/'direct.json').write_text(json.dumps(list(offers.values()),ensure_ascii=False,indent=1),'utf8')
