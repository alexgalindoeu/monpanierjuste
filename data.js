// Logos de las enseignes (carpeta brands/) y rutas de su página. Vacío hasta que haya cadenas francesas:
// añade aquí 'Nombre de la enseigne': 'archivo.svg' cuando su logo esté en brands/.
const brandFiles={}
const slugEnseigne=s=>(brandFiles[s]||s).split('.')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function storePath(s){return 'enseignes/'+slugEnseigne(s)+'/'}
function brandIcon(s,base=''){return brandFiles[s]?'<img class="chain" width="22" height="22" alt="" src="'+base+'brands/'+brandFiles[s]+'">':''}
if(typeof module!=='undefined')module.exports={brandFiles,storePath,brandIcon}
