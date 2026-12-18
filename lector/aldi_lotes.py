"""Descarga secuencial de secciones públicas de alimentación. Guarda resultados solo en local."""
import json, re, subprocess, sys, time
from pathlib import Path
from datetime import date
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree

root=Path(sys.argv[1])/('aldi-'+date.today().isoformat())
root.mkdir(exist_ok=True,parents=True)
host='https://www.aldi.fr'
agent='OnAcheteQuoi'
def fetch(url):
    time.sleep(4)
    result=subprocess.run(['curl.exe','--max-time','35','-sS','-f','-A',agent,'-w','%{http_code}',url],stdout=subprocess.PIPE,check=True)
    data=result.stdout[:-3]
    if result.stdout[-3:]!=b'200' or re.search(b'<title>.*?(captcha|access denied|just a moment)',data,re.I):
        raise RuntimeError(url)
    return data

robots=RobotFileParser()
robots.parse(fetch(host+'/robots.txt').decode().splitlines())
if robots.crawl_delay(agent) and robots.crawl_delay(agent)>4:raise RuntimeError('Revisar la frecuencia')
mapping=host+'/sitemaps/.aldi-nord-sitemap-pages.xml'
if not robots.can_fetch(agent,mapping):raise RuntimeError(mapping)
tree=ElementTree.fromstring(fetch(mapping))
urls=[x.text for x in tree.findall('.//{*}loc') if x.text and x.text.startswith(host+'/produits/') and re.fullmatch(
    r'/produits/(?:(?:boissons|charcuterie|epicerie-salee|epicerie-sucree|pain-viennoiserie|produits-laitiers|surgeles|viande-poisson)(?:/[a-z0-9-]+)?|hygiene-beaute-bebe/produits-pour-bebe|produits-festifs-noel)\.html',x.text[len(host):])]
print(len(urls),'secciones',flush=True)
for url in sorted(set(urls)):
    if not robots.can_fetch(agent,url):continue
    file=root/(url.split('/produits/')[1].replace('/','_')+'.json')
    if file.exists():continue
    data=fetch(url).decode('utf8')
    if 'product-tile' not in data and ('www.aldi.fr/produits/' not in data or '<h1' not in data):
        raise RuntimeError('Revisar HTML '+url)
    file.write_text(json.dumps(dict(url=url,html=data),ensure_ascii=False),'utf8')
    print(file.name,data.count('class="product-tile"'),flush=True)
