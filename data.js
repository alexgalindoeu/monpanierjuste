const brandFiles={Biocoop:'biocoop.ico','Grand Frais':'grand-frais.png','Intermarché':'intermarche.ico','La Vie Claire':'la-vie-claire.webp',Naturalia:'naturalia.png',Netto:'netto.ico','E.Leclerc':'leclerc.svg',Aldi:'aldi.svg',Lidl:'lidl.svg',Carrefour:'carrefour.png',Auchan:'auchan.svg'}

const slugEnseigne=s=>(brandFiles[s]?.split('.')[0]||s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function storePath(s){return 'enseignes/'+slugEnseigne(s)+'/'}
function brandIcon(s,base=''){return brandFiles[s]?'<img class="chain" width="22" height="22" alt="" src="'+base+'brands/'+brandFiles[s]+'">':''}
if(typeof module!=='undefined')module.exports={brandFiles,storePath,brandIcon}
