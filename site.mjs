// Parte común de la web francesa: preguntas frecuentes, pie de página y páginas informativas y legales.
// Textos propios en francés. Los datos del titular se rellenan solo en TITULAIRE (más abajo).
// Los textos legales conviene que los revise un abogado antes del lanzamiento.
import { KATALOG } from './katalog.mjs'

// ───────── Datos del titular (ÚNICO sitio donde se escriben) ─────────
// El titular es una persona física residente en España, no una empresa. Mientras un campo esté vacío,
// las páginas usan una redacción genérica («l’éditeur du site») y no muestran huecos ni marcadores.
//   nom       → nombre o nombre comercial con el que se identifica (la LCEN francesa pide el nombre del editor)
//   email     → correo de contacto público (imprescindible antes de lanzar la web)
//   pays      → país de residencia (para la ley aplicable y la autoridad de protección de datos)
//   adresse   → domicilio postal (opcional; necesario si hay actividad económica, p. ej. anuncios)
//   nif       → NIF/identificación fiscal (opcional; misma salvedad)
//   hebergeur → nombre y dirección del alojamiento (obligatorio en las mentions légales francesas)
export const TITULAIRE = { nom: '', email: 'contact@onachetequoi.fr', pays: 'Espagne', adresse: '', nif: '', hebergeur: 'GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis' }

export const LEGAL_PAGES = {
  method: 'comment-ca-marche/',
  faq: 'questions/',
  about: 'a-propos/',
  privacy: 'confidentialite/',
  terms: 'conditions-generales/',
  cookies: 'cookies/'
}

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// ───────── Ayudantes de identificación y contacto ─────────
const W = TITULAIRE
const PAYS_EN = { Espagne: 'en Espagne' }
const paysEn = PAYS_EN[W.pays] || 'en ' + W.pays
const mail = () => W.email ? `<a href="mailto:${esc(W.email)}">${esc(W.email)}</a>` : ''
// Dónde escribir: el correo si está relleno; si no, una frase genérica que remite a la página de contacto.
const contact = (home = '../') => mail() || `l’adresse e-mail de l’éditeur du site (<a href="${home}${LEGAL_PAGES.about}">À propos et contact</a>)`
const editeur = () => W.nom ? esc(W.nom) : 'l’éditeur du site On achète quoi ?'
const extra = () => [W.adresse && 'adresse : ' + esc(W.adresse), W.nif && 'NIF : ' + esc(W.nif)].filter(Boolean).join(', ')
const identite = () => `${editeur()}, personne physique résidant ${esc(paysEn)}${extra() ? ' (' + extra() + ')' : ''}`

// Nombres de las cadenas, en la lista «A, B et C», tomados del catálogo (no se fija ningún número en el texto).
const enseignes = () => (KATALOG?.cadenas || []).map(c => c.n)
const liste = xs => xs.join(', ').replace(/, ([^,]*)$/, ' et $1')
const nEnseignes = () => { const n = enseignes().length; return `${n} enseigne${n > 1 ? 's' : ''}` }
const quiComparons = () => enseignes().length ? `Nous comparons actuellement ${nEnseignes()} : ${liste(enseignes())}.` : 'Nous ajoutons les enseignes au fur et à mesure que nous disposons de prix fiables et publics.'

// ───────── Preguntas frecuentes ─────────
// «{home}» se sustituye por la ruta relativa a la portada al pintar la pregunta.
export function faqItems() {
  return [
    ['Comment fonctionne le comparateur ?',
     'Tapez le nom d’un produit, par exemple « lait » ou « œufs ». Nous affichons les prix dans plusieurs enseignes, le prix au kilo, au litre ou à la pièce, et l’enseigne où vous paierez le moins. Vous pouvez ajouter des produits à votre liste de courses et voir dans quelle enseigne la liste complète revient le moins cher.'],
    ['Quels magasins comparez-vous ?',
     `${quiComparons()} D’autres enseignes suivront dès que nous aurons des prix fiables et accessibles à tous.`],
    ['D’où viennent les prix ?',
     'Les prix des sites officiels sont identifiés et reliés aux fiches des enseignes. Les autres prix proviennent d’Open Prices (Open Food Facts), hors promotions signalées. La date des données est indiquée sur les pages.'],
    ['À quelle fréquence mettez-vous les prix à jour ?',
     'Les relevés sont ponctuels, sans fréquence garantie. Le prix en magasin a pu changer depuis notre dernier relevé : considérez nos prix comme indicatifs et vérifiez le prix en rayon ou sur le site de l’enseigne.'],
    ['Le comparateur est-il gratuit ?',
     'Oui. Pas de compte à créer, rien à payer. Votre liste de courses et le département choisi sont enregistrés uniquement dans votre navigateur.'],
    ['Pourquoi le prix de mon magasin est-il différent ?',
     'Les prix peuvent varier d’un magasin à l’autre d’une même enseigne, d’une ville à l’autre et d’un jour à l’autre. Les prix des services de livraison sont parfois plus élevés qu’en magasin. S’y ajoutent les promotions réservées à l’application ou à la carte de fidélité, que nous ne prenons pas en compte.'],
    ['Les enseignes paient-elles pour apparaître dans les résultats ?',
     'Non. Personne ne paie pour une position ou une mise en avant, et le site ne contient pas de publicité. L’ordre dépend du prix du produit et du prix au kilo, au litre ou à la pièce ; pour la liste de courses, il dépend aussi de la présence de tous les produits dans l’enseigne. Les détails sont sur la page <a href="{home}comment-ca-marche/#classement">Comment ça marche</a>.'],
    ['Qu’est-ce que le prix à l’unité ?',
     'C’est le prix au kilo, au litre ou à la pièce. Il permet de comparer des formats de tailles différentes : le grand format n’est pas toujours le moins cher.'],
    ['Tenez-vous compte des promotions et des prix avec carte de fidélité ?',
     'Nous affichons le prix visible par tous les clients. Quand l’enseigne indique un prix habituel et un prix réduit, nous signalons la promotion. Les prix réservés à l’application, à un coupon ou à une carte de fidélité ne sont pas pris en compte.'],
    ['À quoi sert le choix de la zone ?',
     'La zone est votre département. Elle permet de filtrer la carte et les résultats de recherche par département. Votre choix est enregistré uniquement dans votre navigateur. La liste compare les magasins de votre département et propose aussi une estimation nationale par enseigne.'],
    ['D’où viennent les photos des produits ?',
     'Les photos sont affichées depuis les serveurs des magasins. Elles appartiennent à leurs propriétaires et sont données à titre indicatif : l’emballage en magasin peut être différent.'],
    ['Le site contient-il de la publicité ou des traceurs ?',
     'Non. Nous n’utilisons ni publicité, ni cookies, ni outils de mesure d’audience. Si cela devait changer, nous vous demanderions votre accord avant d’enregistrer quoi que ce soit et nous mettrions à jour la <a href="{home}confidentialite/">politique de confidentialité</a>.'],
    ['Comment signaler un prix erroné ?',
     `Écrivez-nous en indiquant le produit, l’enseigne et la date. Chaque signalement est vérifié et le prix erroné est corrigé ou retiré. Contact : ${contact('{home}')}.`]
  ]
}
export const FAQ = faqItems()

const reponse = (a, home) => a.replaceAll('{home}', home)

export function faqBlock(limit = FAQ.length, home = '') {
  return `<section class="faq" aria-labelledby="faq-title"><h2 id="faq-title">Questions sur le comparateur</h2>
  ${FAQ.slice(0, limit).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${reponse(a, home)}</p></details>`).join('')}
  ${limit < FAQ.length ? `<p class="faq-more"><a href="${home}${LEGAL_PAGES.faq}">Toutes les questions →</a></p>` : ''}</section>`
}

// Pie común. «home» es la ruta relativa a la portada (''/'../'/'../../').
export function siteFooter(home, { categories = [], categoryPaths = [] } = {}) {
  const col = (title, links) => `<div><h2>${title}</h2><ul>${links.map(([href, text]) => `<li><a href="${home}${href}">${text}</a></li>`).join('')}</ul></div>`
  return `<footer class="site"><div class="wrap">
  <div class="site-brand"><a href="${home}"><img src="${home}logo.svg" width="40" height="40" alt="">On achète quoi ?</a>
  <p>Nous comparons les prix des courses du quotidien dans les supermarchés français, aussi au kilo, au litre et à la pièce.</p></div>
  ${col('Parcourir', [['produits/', 'Catalogue des produits'], ['enseignes/', 'Enseignes'], ['prospectus/', 'Prospectus'], ['guides/', 'Guides et actualités'], ...categories.map((c, k) => [categoryPaths[k], c])])}
  ${col('On achète quoi ?', [[LEGAL_PAGES.method, 'Comment ça marche'], [LEGAL_PAGES.faq, 'Questions fréquentes'], [LEGAL_PAGES.about, 'À propos, contact et mentions légales']])}
  ${col('Informations légales', [[LEGAL_PAGES.privacy, 'Politique de confidentialité'], [LEGAL_PAGES.terms, 'Conditions générales d’utilisation'], [LEGAL_PAGES.cookies, 'Cookies et stockage du navigateur']])}
  </div><div class="wrap site-bottom">
  <p>Prix en ligne : <a href="${home}produits/sites-officiels/">sites officiels</a> · Relevés locaux : <a href="https://prices.openfoodfacts.org/">Open Prices</a> et <a href="https://world.openfoodfacts.org/">Open Food Facts</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a> · <a href="https://github.com/alexgalindoeu/monpanierjuste/blob/main/katalog/katalog.json">Base adaptée sous la même licence</a> · Photos : contributeurs Open Food Facts (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>). Localisation : © <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a></p>
  <p>© 2026 On achète quoi ? · Les prix sont indicatifs et peuvent varier selon le magasin et la ville.${W.email ? ' · Contact : ' + mail() : ''}</p>
  <p>Les noms et logos des enseignes ainsi que les photos des produits appartiennent à leurs propriétaires et servent uniquement à identifier les magasins et à illustrer les produits. On achète quoi ? n’est lié à aucune de ces enseignes.</p>
  </div></footer>`
}

const section = (title, body, id = '') => `<h2${id ? ` id="${id}"` : ''}>${title}</h2>${body}`
const p = (...xs) => xs.map(x => `<p>${x}</p>`).join('')
const ul = xs => '<ul>' + xs.map(x => `<li>${x}</li>`).join('') + '</ul>'

// Páginas informativas y legales: [ruta, título, descripción, html, json-ld opcional]
export function legalPages() {
  const updated = '<p class="note">Dernière mise à jour : 14 décembre 2026</p>'
  const faq = faqItems()
  return [
    [LEGAL_PAGES.method, 'Comment ça marche : d’où viennent les prix', 'D’où viennent nos prix, comment nous calculons le prix au kilo ou au litre, comment nous classons les résultats et ce que nos données ne couvrent pas.',
      '<h1>Comment fonctionne On achète quoi ?</h1>' + updated +
      section('D’où viennent les prix', p(`Les prix des sites officiels sont identifiés et reliés aux fiches des enseignes. Les autres prix proviennent d’Open Prices (Open Food Facts), hors promotions signalées. ${quiComparons()} La date du dernier relevé est indiquée à côté des prix.`,
        'Pour chaque code-barres et magasin, nous conservons la dernière observation disponible dans les 30 jours précédant l’import. Les magasins et dates peuvent différer au sein du même panier. Les prix ne sont pas nationaux.')) +
      section('Prix au kilo, au litre et à la pièce', p('Nous divisons le prix du paquet par son contenu indiqué sur l’étiquette. Exemple : 1,5 l d’eau à 0,60 € revient à 0,40 € le litre. Pour les produits vendus à la pièce, comme les œufs, nous calculons le prix d’une pièce.')) +
      section('Comment nous reconnaissons le même produit d’une enseigne à l’autre', p('Par le code-barres EAN-8 ou EAN-13, après contrôle de la clé. Nous comparons ainsi exactement le même produit, et non un produit similaire.',
        'Les prix au kilo ou au litre facilitent la lecture des différents formats. Une fiche produit compare le même code-barres entre enseignes. Les tableaux par famille comparent aussi plusieurs marques ou formats, en retenant le prix unitaire le plus bas relevé pour chaque enseigne. Les produits sans code-barres vendus au kilo ou à la pièce sont enregistrés séparément pour chaque magasin.')) +
      section('Classement des résultats', p('Personne ne paie pour une place dans les résultats ni pour la mise en avant d’une enseigne ou d’une marque. Le site ne contient ni publicité ni liens d’affiliation. Le classement dépend uniquement de ces critères :') +
        ul(['<b>le prix :</b> dans les tableaux, les enseignes sont classées de la moins chère à la plus chère et, quand les formats diffèrent, selon le prix au kilo, au litre ou à la pièce ;',
          '<b>la disponibilité dans l’enseigne :</b> une enseigne n’apparaît dans la comparaison que si nous connaissons le prix du produit ;',
          '<b>la zone choisie :</b> le filtre départemental est facultatif dans la recherche. Les totaux de la liste restent calculés sur toute la France ;',
          '<b>la pertinence de la recherche :</b> le moteur de recherche affiche d’abord les produits qui correspondent le mieux à votre saisie, puis ceux disponibles dans le plus grand nombre d’enseignes.']) +
        p('Sur la page d’accueil, la rubrique des promotions présente les produits dont la baisse par rapport au prix habituel indiqué par l’enseigne est la plus forte.'), 'classement') +
      section('Promotions', p('Nous considérons comme promotion un produit pour lequel l’enseigne affiche un prix réduit à côté de son prix habituel. L’information vient de l’enseigne et nous ne la vérifions pas de façon indépendante.')) +
      section('Zone', p('La zone est le département que vous choisissez vous-même ou que vous indiquez par votre code postal. Le code postal est converti en département dans votre navigateur et n’est enregistré nulle part. Seuls les magasins présents dans notre échantillon de prix sont affichés.')) +
      section('Limites', ul(['Les prix peuvent varier d’un magasin à l’autre d’une même enseigne et d’une ville à l’autre.',
        'Les prix réservés à l’application, à un coupon ou à une carte de fidélité ne sont pas pris en compte.',
        'La disponibilité des produits peut changer et le prix a pu évoluer depuis le dernier relevé.',
        'Vérifiez toujours le prix en rayon, en caisse ou sur le site de l’enseigne.'])) +
      section('Licences et droits des tiers', ul(['Emplacement des magasins par zone : © contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, licence ODbL.',
        'Les photos des produits sont affichées depuis les serveurs des magasins. Elles appartiennent à leurs propriétaires et sont données à titre indicatif.',
        'Les noms et logos des enseignes appartiennent à leurs propriétaires. On achète quoi ? n’est lié à aucune d’entre elles.',
        'Polices Archivo, Public Sans et IBM Plex Mono : SIL Open Font License.']))],

    [LEGAL_PAGES.faq, 'Questions fréquentes', 'Les réponses aux questions les plus fréquentes sur le comparateur de prix On achète quoi ?.',
      '<h1>Questions fréquentes</h1>' + faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${reponse(a, '../')}</p></details>`).join(''),
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: reponse(a, '../').replace(/<[^>]+>/g, '') } })) }],

    [LEGAL_PAGES.about, 'À propos, contact et mentions légales', 'Qui sommes-nous, comment fonctionne On achète quoi ? et comment nous contacter, notamment pour signaler un prix erroné.',
      '<h1>À propos et contact</h1>' + updated +
      section('Qu’est-ce que On achète quoi ?', p('On achète quoi ? est un comparateur gratuit des prix des courses du quotidien dans les supermarchés français. Vous saisissez un produit et voyez où il est le moins cher, aussi au kilo, au litre ou à la pièce. Avec vos produits, vous pouvez composer une liste de courses et voir dans quelle enseigne elle revient le moins cher.',
        `Le site est édité par ${identite()}. Il est indépendant des enseignes et les prix proviennent de pages accessibles à tous. Les détails figurent sur la page <a href="../${LEGAL_PAGES.method}">Comment ça marche</a>.`)) +
      section('Comment le site est financé', p('Le site est gratuit, sans compte, sans publicité et sans frais. Personne ne paie pour une position dans les résultats : le classement dépend uniquement du prix et de la disponibilité.')) +
      section('Contact', p(W.email ? `Écrivez-nous : ${mail()}.` : 'Écrivez à l’éditeur du site à son adresse e-mail.',
        'Nous répondons généralement sous quelques jours ouvrés. Nous ne répondons pas aux questions sur des achats précis et ne conseillons pas dans le choix des produits : c’est un comparateur de prix.') +
        ul(['<b>Prix erroné.</b> Indiquez le produit, l’enseigne, la date et l’endroit où vous avez vu le bon prix. Chaque signalement est vérifié et le prix est corrigé ou retiré.',
          '<b>Données personnelles.</b> Consultez la <a href="../' + LEGAL_PAGES.privacy + '">politique de confidentialité</a>.',
          '<b>Demandes des titulaires de droits</b> (photos, marques). Précisez le contenu concerné : nous l’examinerons et le retirerons si nécessaire.',
          '<b>Idées et remarques</b> sur le site.'])) +
      section('Mentions légales', ul([`<b>Éditeur :</b> ${identite()}. Contact : ${contact()}.`,
        '<b>Directeur de la publication :</b> l’éditeur du site.',
        `<b>Hébergeur :</b> ${esc(W.hebergeur)}.`]), 'mentions-legales') +
      section('Voir aussi', p(`<a href="../${LEGAL_PAGES.faq}">Questions fréquentes</a> · <a href="../${LEGAL_PAGES.terms}">Conditions générales d’utilisation</a> · <a href="../${LEGAL_PAGES.privacy}">Politique de confidentialité</a>`))],

    [LEGAL_PAGES.privacy, 'Politique de confidentialité', 'Quelles données On achète quoi ? traite, dans quel but et quels sont vos droits.',
      '<h1>Politique de confidentialité</h1>' + updated +
      section('En bref', ul(['Le site fonctionne sans compte, sans publicité, sans mesure d’audience et sans cookies.',
        'Votre liste de courses et le département choisi sont enregistrés uniquement dans votre navigateur et ne nous sont pas transmis.',
        'Nous ne recevons des données personnelles que si vous nous écrivez.',
        'Nous ne vendons pas de données et ne créons pas de profils d’utilisateurs.'])) +
      section('1. Responsable du traitement', p(`Le responsable du traitement des données personnelles est ${identite()}. Contact, y compris pour les questions relatives aux données personnelles : ${contact()}.`,
        'Nous traitons les données conformément au règlement (UE) 2016/679 (RGPD) et à la loi espagnole sur la protection des données (LOPDGDD), le responsable résidant en Espagne.')) +
      section('2. Données traitées, finalités et bases légales',
        '<h3>2.1. Consultation du site</h3>' + p('Pour afficher une page, votre navigateur se connecte aux serveurs qui l’hébergent. L’hébergeur voit alors votre adresse IP, la page demandée et les informations du navigateur, et peut les enregistrer dans des journaux techniques.') +
        ul(['Finalité : afficher le site et le protéger contre les abus.', 'Base légale : notre intérêt légitime à disposer d’un site fonctionnel et sûr (art. 6, paragraphe 1, point f du RGPD).', 'Durée : l’hébergeur conserve les journaux selon ses propres règles, en général peu de temps.']) +
        '<h3>2.2. Données enregistrées dans votre navigateur</h3>' + p('La liste de courses (<code>liste-v1</code>) et le département choisi (<code>zone-v1</code>) restent sur votre appareil. Nous n’y avons pas accès ; le code postal saisi est converti en département dans le navigateur et n’est pas enregistré. Détails : <a href="../' + LEGAL_PAGES.cookies + '">cookies et stockage du navigateur</a>.') +
        '<h3>2.3. Photos et liens vers les magasins</h3>' + p('Les photos des produits sont affichées depuis les serveurs des magasins : ces serveurs voient l’adresse IP et les informations du navigateur de la personne qui ouvre la page. En cliquant sur « Voir sur le site », vous quittez notre site et les règles du magasin concerné s’appliquent. Nous n’avons aucune influence sur la façon dont les magasins traitent les données.') +
        '<h3>2.4. Messages que vous nous envoyez</h3>' + p('Quand vous nous écrivez par e-mail, nous traitons votre adresse et le contenu du message pour vous répondre et traiter votre demande, par exemple un prix erroné.') +
        ul(['Base légale : notre intérêt légitime à répondre aux messages (art. 6, paragraphe 1, point f du RGPD) et, lorsque vous nous demandez d’agir, l’art. 6, paragraphe 1, point b du RGPD.', 'Durée : jusqu’au traitement de la demande, puis 12 mois au plus, sauf obligation légale de conservation plus longue ou besoin de défendre nos droits.']) +
        p('La communication de vos données est facultative, mais sans elles nous ne pouvons pas vous répondre.')) +
      section('3. Destinataires', p('Les données peuvent être traitées par des prestataires techniques agissant pour notre compte : l’hébergeur et le fournisseur de messagerie. Nous pouvons les communiquer aux autorités publiques si la loi l’exige. Nous ne vendons pas de données. Si un prestataire traite des données hors de l’Espace économique européen, nous exigeons les garanties prévues par le RGPD, par exemple les clauses contractuelles types.')) +
      section('4. Absence de profilage', p('Nous ne prenons aucune décision automatisée vous concernant et ne créons pas de profils d’utilisateurs.')) +
      section('5. Vos droits', p('Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation du traitement, de portabilité et d’opposition au traitement fondé sur l’intérêt légitime. Vous pouvez aussi définir des directives relatives au sort de vos données après votre décès. Pour exercer ces droits, écrivez à : ' + contact() + '.',
        'Vous pouvez également introduire une réclamation auprès d’une autorité de contrôle. Le responsable résidant en Espagne, l’autorité chef de file est l’Agence espagnole de protection des données (<a href="https://www.aepd.es/">AEPD</a>, C/ Jorge Juan 6, 28001 Madrid). Vous pouvez aussi saisir la Commission nationale de l’informatique et des libertés (<a href="https://www.cnil.fr/">CNIL</a>, 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07), qui transmettra votre réclamation à l’autorité chef de file.')) +
      section('6. Modifications', p('Toute modification importante de cette politique sera annoncée sur cette page, avec une nouvelle date de mise à jour. Si nous introduisons un jour de la publicité ou de la mesure d’audience, nous mettrons d’abord cette politique à jour et demanderons votre consentement lorsque la loi l’exige.'))],

    [LEGAL_PAGES.terms, 'Conditions générales d’utilisation', 'Les règles d’utilisation du comparateur de prix On achète quoi ?.',
      '<h1>Conditions générales d’utilisation</h1>' + updated +
      section('Article 1. Objet', p('Les présentes conditions générales d’utilisation (CGU) fixent les règles d’utilisation du site On achète quoi ? (ci-après : le Site).',
        `Le Site est édité par ${identite()}. Contact : ${contact()}.`,
        'L’éditeur résidant en Espagne, son activité relève aussi de la loi espagnole 34/2002 sur les services de la société de l’information et le commerce électronique (LSSI-CE). Le Site s’adresse aux utilisateurs en France.')) +
      section('Article 2. Services', p('Le Site permet gratuitement :') + ul(['de rechercher des produits et de comparer leurs prix dans plusieurs enseignes ;',
        'de comparer les prix au kilo, au litre ou à la pièce ;',
        'de consulter les enseignes, leurs promotions et les liens vers leurs catalogues ;',
        'de créer une liste de courses dans le navigateur et de voir dans quelle enseigne elle revient le moins cher ;',
        'de choisir la zone (département) où vous faites vos courses.']) +
        p('L’utilisation du Site ne nécessite pas de compte.')) +
      section('Article 3. Conditions techniques', p('Le Site nécessite un appareil connecté à Internet et un navigateur à jour avec JavaScript et le stockage local activés. La liste de courses et le moteur de recherche ne fonctionnent pas sans JavaScript.')) +
      section('Article 4. Caractère indicatif des prix', p('Les prix proviennent des sites des enseignes ou de relevés locaux Open Prices et peuvent être obsolètes ou différer des prix d’un magasin ou d’une ville donnés. Ils ne constituent pas une offre de vente. Le Site ne vend aucun produit et n’intervient pas dans la vente. Les informations sur les promotions proviennent des enseignes.',
        'Personne ne paie pour une position dans les résultats. Le classement dépend du prix, du prix à l’unité, de la disponibilité du produit dans l’enseigne et de la zone choisie, comme indiqué sur la page <a href="../' + LEGAL_PAGES.method + '#classement">Comment ça marche</a>.')) +
      section('Article 5. Règles d’utilisation', p('Il est interdit de transmettre au Site des contenus illicites, de tenter d’accéder à des parties du Site ou du serveur non destinées aux utilisateurs ou de perturber son fonctionnement, notamment par l’extraction massive et automatisée de données.')) +
      section('Article 6. Responsabilité', p('L’éditeur veille à la fiabilité des données mais ne garantit pas que les prix soient toujours à jour et complets. Il n’est pas responsable des décisions d’achat prises sur la base de la comparaison ni des interruptions causées par des tiers, comme les hébergeurs. Ces dispositions n’excluent pas la responsabilité que la loi interdit d’exclure et ne limitent pas les droits du consommateur.')) +
      section('Article 7. Réclamations', p('Les réclamations relatives au fonctionnement du Site peuvent être adressées à : ' + contact() + '. Décrivez le problème et indiquez une adresse e-mail de réponse. Nous répondons sous 14 jours.',
        'Les prix erronés se signalent de la même manière, en indiquant le produit, l’enseigne et la date.')) +
      section('Article 8. Propriété intellectuelle et droits des tiers', p('La mise en page et les textes du Site sont protégés par le droit d’auteur. Les noms et logos des enseignes ainsi que les photos des produits appartiennent à leurs propriétaires et servent uniquement à identifier les magasins et à illustrer les produits. Les données sur les magasins par zone proviennent d’OpenStreetMap (© contributeurs OpenStreetMap, licence ODbL). Le Site contient des liens vers des sites de magasins sur lesquels l’éditeur n’a aucun contrôle.')) +
      section('Article 9. Règlement des litiges', p('En tant que consommateur, vous pouvez recourir gratuitement à un médiateur de la consommation ou à d’autres modes de règlement extrajudiciaire des litiges. Des informations sont disponibles sur le site de la <a href="https://www.economie.gouv.fr/mediation-conso">médiation de la consommation</a> et auprès du Centre européen des consommateurs.')) +
      section('Article 10. Modification des CGU et droit applicable', p('Toute modification des CGU sera annoncée sur cette page au moins 7 jours à l’avance. Les modifications n’affectent pas les droits acquis avant leur entrée en vigueur.',
        `Les présentes CGU sont soumises au droit ${esc(W.pays === 'Espagne' ? 'espagnol' : 'du pays de l’éditeur')}. Ce choix ne prive pas le consommateur de la protection que lui assurent les dispositions impératives du pays de sa résidence habituelle, notamment le droit français.`))],

    [LEGAL_PAGES.cookies, 'Cookies et stockage du navigateur', 'Quels cookies et quel stockage du navigateur On achète quoi ? utilise.',
      '<h1>Cookies et stockage du navigateur</h1>' + updated +
      p('Le Site <b>n’utilise pas de cookies</b>, ni outils de mesure d’audience, ni publicité. Il utilise uniquement le stockage local du navigateur (localStorage) pour mémoriser ce que vous demandez vous-même. Ces données ne nous sont pas transmises.') +
      '<table><thead><tr><th>Clé</th><th>À quoi elle sert</th><th>Durée</th></tr></thead><tbody>' +
      [['liste-v1', 'Votre liste de courses : identifiants des produits et quantités', 'Jusqu’à ce que vous la supprimiez'],
        ['zone-v1', 'Le département choisi', 'Jusqu’à ce que vous la supprimiez ou choisissiez « toute la France »'],
        ['favoris-v1', 'Vos produits favoris', 'Jusqu’à ce que vous les supprimiez'],
        ['enseigne-preferee-v1', 'Votre enseigne préférée', 'Jusqu’à ce que vous la supprimiez']]
        .map(([k, v, t]) => `<tr><td><code>${k}</code></td><td>${v}</td><td>${t}</td></tr>`).join('') + '</tbody></table>' +
      section('Votre consentement est-il nécessaire ?', p('Non. Ces enregistrements sont strictement nécessaires aux fonctions que vous demandez expressément (liste de courses, favoris et choix de la zone) : conformément à l’article 5, paragraphe 3 de la directive 2002/58/CE, à l’article 82 de la loi Informatique et Libertés et à l’article 22, paragraphe 2 de la loi espagnole LSSI, ils ne nécessitent pas de consentement. Si nous introduisons un jour des statistiques ou de la publicité, nous vous demanderons votre accord avant d’enregistrer quoi que ce soit.')) +
      section('Photos depuis les serveurs des magasins', p('Les photos des produits se chargent depuis les serveurs des magasins. Nous n’y ajoutons rien, mais ces serveurs voient l’adresse IP et les informations du navigateur. Nous l’expliquons dans la <a href="../' + LEGAL_PAGES.privacy + '">politique de confidentialité</a>. Les polices font partie de notre site et ne sont pas chargées depuis des tiers.')) +
      section('Comment supprimer ces données', p('Dans les réglages du navigateur, supprimez les données du site On achète quoi ?. Vous pouvez retirer les produits de votre liste sur la page de la liste et changer de zone sur la page « Zone ».'))]
  ]
}
