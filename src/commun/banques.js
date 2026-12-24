// Banques, néobanques et plateformes connues : nom, site officiel, couleur principale, autres noms. Les logos sont pris sur ces sites quand on fabrique le logiciel (construction/logos.js).
(function (racine, fabrique) { if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./calcul')); else racine.Banques = fabrique(racine.Calcul); })(typeof self !== 'undefined' ? self : this, function (K) {
  const TEXTE = `
France EUR
BoursoBank|boursobank.com+boursorama.com|#d6006f|Boursorama,Bourso
BNP Paribas|mabanque.bnpparibas+group.bnpparibas+bnpparibas.com|#00915a|BNP
Crédit Agricole|credit-agricole.fr|#007d8f|CA
LCL|lcl.fr|#1f3f9a|Le Crédit Lyonnais
Société Générale|particuliers.sg.fr+sg.fr+societegenerale.com|#e60028|SG
Caisse d’Épargne|caisse-epargne.fr+groupebpce.com|#e3001b|CE,Caisse Epargne
Banque Populaire|banquepopulaire.fr|#0a6eb4|BP
Crédit Mutuel|creditmutuel.fr|#1d4f9c|CM
Crédit Mutuel de Bretagne|cmb.fr+cmb.bzh|#00703c|CMB
Arkéa|arkea.com+cm-arkea.com|#e4003a|
CIC|cic.fr|#0a6b9d|
La Banque Postale|labanquepostale.fr|#0b3a82|Banque Postale,LBP
Crédit Coopératif|credit-cooperatif.coop|#0067a5|
Fortuneo|fortuneo.fr|#7ab317|
Hello bank!|hellobank.fr|#1eb4c8|Hellobank
Monabanq|monabanq.com|#e5007d|
BforBank|bforbank.com|#003a70|
Orange Bank|orangebank.fr|#ff7900|
AXA Banque|axabanque.fr|#00008f|AXA
Louvre Banque Privée|louvrebanqueprivee.fr|#1b2a49|
Nickel|nickel.eu|#ff5f00|Compte Nickel
Sumeria|sumeria.eu|#2b6cff|Lydia
Green-Got|green-got.com|#0b6b46|
Helios|helios.do|#0d3b34|
Qonto|qonto.com|#1d1d1b|
Shine|shine.fr|#5b3df5|
Pixpay|pixpay.fr|#5a31f4|
Kard|kard.eu|#4b2bff|
Cofidis|cofidis.fr|#f5a800|
Cetelem|cetelem.fr+cetelem.com|#4ea52b|
Floa|floabank.fr|#ff4f5e|
Distingo Bank|distingobank.fr|#0b5cab|Distingo
Milleis|milleis.fr|#1f2a44|
Swile|swile.co|#5b3df5|
Edenred|edenred.fr|#f72717|Ticket Restaurant
Placements -
Bricks|bricks.co|#1a3dff|Bricks.co,Brix
Trade Republic|traderepublic.com|#111111|
Yomoni|yomoni.fr|#1c2b59|
Nalo|nalo.fr|#1a3b5d|
Ramify|ramify.fr|#13294b|
Goodvest|goodvest.fr|#0a5c43|
Linxea|linxea.com|#0f4c81|
Spirica|spirica.fr|#00826e|
Suravenir|suravenir.fr|#e4003a|
Generali|generali.fr|#c21b17|
Natixis Interépargne|natixis.com+interepargne.natixis.com|#581d74|Natixis
Amundi|amundi-ee.com|#003c71|
Epsor|epsor.fr|#3b35d9|
DEGIRO|degiro.fr|#009fdf|
Interactive Brokers|interactivebrokers.com|#d81222|IBKR
Saxo|home.saxo|#0b2e6f|Saxo Banque,Saxo Bank
Bourse Direct|boursedirect.fr|#e2001a|
eToro|etoro.com|#13c636|
XTB|xtb.com|#e00a18|
Scalable Capital|scalable.capital|#00504e|
Trading 212|trading212.com|#00a7e1|
La Première Brique|lapremierebrique.fr|#f26b3a|
Homunity|homunity.com|#0e2a47|
Fundimmo|fundimmo.com|#f39200|
Raizers|raizers.com|#0f2c4c|
October|october.eu|#1c1c4b|
Enky|enky.com|#1a1a1a|
Louve Invest|louveinvest.com|#101a3c|
Corum|corum.fr|#8b1d41|
Cryptos -
Bitstack|bitstack-app.com|#ff6b00|
Coinbase|coinbase.com|#0052ff|
Binance|binance.com|#f0b90b|
Kraken|kraken.com|#7132f5|
Bitpanda|bitpanda.com|#0b9e6d|
Ledger|ledger.com|#111111|
Trezor|trezor.io|#0f6148|
Coinhouse|coinhouse.com|#0f2b5b|
Paymium|paymium.com|#1e88c7|
Meria|meria.com|#4b2bd6|
Crypto.com|crypto.com|#103f68|
Bitvavo|bitvavo.com|#1a52e6|
OKX|okx.com|#111111|
Bybit|bybit.com|#f7a600|
KuCoin|kucoin.com|#01bc8d|
Bitget|bitget.com|#00a6b8|
Gemini|gemini.com|#0ba7c4|
Bitstamp|bitstamp.net|#0a7a3f|
MetaMask|metamask.io|#f6851b|
Swissborg|swissborg.com|#01c38d|
Nexo|nexo.com|#1f4bff|
Relai|relai.app|#ff7a1a|
Swan Bitcoin|swanbitcoin.com|#e64b2c|Swan
CoinSpot|coinspot.com.au|#1570b8|
Swyftx|swyftx.com|#0b6cff|
Independent Reserve|independentreserve.com|#1f3a6d|
CoinJar|coinjar.com|#5b2be0|
Australie AUD
Westpac|westpac.com.au|#d5002b|Westpac Banking
Commonwealth Bank|commbank.com.au|#ffcc00|CommBank,CBA
ANZ|anz.com.au|#007dba|
NAB|nab.com.au|#c20000|National Australia Bank
ING Australie|ing.com.au|#ff6200|ING Australia
Macquarie|macquarie.com.au|#111111|
Bendigo Bank|bendigobank.com.au|#a21d3c|
Bankwest|bankwest.com.au|#f37021|
St.George|stgeorge.com.au|#d6002a|Saint George
Bank of Melbourne|bankofmelbourne.com.au|#5b2d82|
BankSA|banksa.com.au|#002f6c|
BOQ|boq.com.au|#5c2d91|Bank of Queensland
Suncorp Bank|suncorpbank.com.au|#00857c|Suncorp
Up|up.com.au|#ff7a64|Up Bank
UBank|ubank.com.au|#6b3df0|
ME Bank|mebank.com.au|#e6007e|
Great Southern Bank|greatsouthernbank.com.au|#0a6e5c|
Bank Australia|bankaust.com.au|#e4002b|
AMP|amp.com.au+amp.com|#0a2f87|AMP Bank
Rabobank Australie|rabobank.com.au|#000099|Rabobank Australia
HSBC Australie|hsbc.com.au|#db0011|HSBC Australia
People First Bank|peoplefirstbank.com.au|#0f3a5f|
Heritage Bank|heritage.com.au|#0a4d3c|
Beyond Bank|beyondbank.com.au|#00a3ad|
Newcastle Permanent|newcastlepermanent.com.au|#0061a1|
CommSec|commsec.com.au|#ffcc00|
Stake|hellostake.com|#111111|
SelfWealth|selfwealth.com.au|#0e2a5c|
Raiz|raizinvest.com.au|#2a7de1|
Spaceship|spaceship.com.au|#ff4b3e|
Pearler|pearler.com|#0f5257|
Vanguard Australie|vanguard.com.au+vanguard.com|#c20029|Vanguard Australia
AustralianSuper|australiansuper.com|#00558c|
Australian Retirement Trust|australianretirementtrust.com.au|#1b365d|ART
Hostplus|hostplus.com.au|#0085ca|
REST|rest.com.au|#00a651|Rest Super
Aware Super|aware.com.au|#5b2d8e|
Hesta|hesta.com.au|#e4572e|
Cbus|cbussuper.com.au|#0072ce|Cbus Super
UniSuper|unisuper.com.au|#0a3a66|
Afterpay|afterpay.com|#b2fce4|
Nouvelle-Zélande NZD
ASB|asb.co.nz|#ffb700|
BNZ|bnz.co.nz|#002f6c|
Kiwibank|kiwibank.co.nz|#5a8f29|
ANZ Nouvelle-Zélande|anz.co.nz|#007dba|ANZ New Zealand
Westpac Nouvelle-Zélande|westpac.co.nz|#d5002b|Westpac New Zealand
Europe -
Revolut|revolut.com|#191c1f|
N26|n26.com|#36a18b|
Wise|wise.com|#9fe870|TransferWise
PayPal|paypal.com|#003087|
bunq|bunq.com|#3394d7|
Vivid|vivid.money|#6b2bff|
ING|ing.com|#ff6200|ING Direct
Belfius|belfius.be|#c30045|
KBC|kbc.be|#00aeef|
BNP Paribas Fortis|bnpparibasfortis.be|#00915a|
Argenta|argenta.be|#009639|
Crelan|crelan.be|#84b819|
Beobank|beobank.be|#e2001a|
Keytrade Bank|keytradebank.be|#00a0df|
Deutsche Bank|deutsche-bank.de|#0018a8|
Commerzbank|commerzbank.de|#ffcc33|
DKB|dkb.de|#148dea|
Comdirect|comdirect.de|#fff500|
Sparkasse|sparkasse.de|#ff0000|
Postbank|postbank.de|#ffcc00|
Rabobank|rabobank.nl|#000099|
ABN AMRO|abnamro.nl+abnamro.com|#009286|
ASN Bank|asnbank.nl|#0a6b3d|
Santander|santander.com|#ec0000|
BBVA|bbva.com|#001391|
CaixaBank|caixabank.es|#007eae|La Caixa
Sabadell|bancsabadell.com|#006dff|Banco Sabadell
Bankinter|bankinter.com|#ff6200|
Openbank|openbank.es|#e4002b|
Intesa Sanpaolo|intesasanpaolo.com+group.intesasanpaolo.com|#258900|
UniCredit|unicredit.it|#e2001a|
Fineco|finecobank.com|#0a3a6b|FinecoBank
Banco BPM|bancobpm.it|#0a7a4c|
Millennium BCP|millenniumbcp.pt|#d1005d|
Caixa Geral de Depósitos|cgd.pt|#005ca9|CGD
Novo Banco|novobanco.pt|#00a19a|
ActivoBank|activobank.pt|#00a3e0|
Erste Bank|erstebank.at|#2870ed|
Raiffeisen Autriche|raiffeisen.at|#ffe600|
AIB|aib.ie|#7f2b7b|Allied Irish Banks
Bank of Ireland|bankofireland.com|#0000ff|
Spuerkeess|spuerkeess.lu|#004b9b|BCEE
BIL|bil.com|#6a1b7a|Banque Internationale à Luxembourg
Andbank|andbank.com|#002d62|
Suisse CHF
UBS|ubs.com|#e60000|
Raiffeisen|raiffeisen.ch|#e2001a|
PostFinance|postfinance.ch|#ffcc00|
Banque Cantonale Vaudoise|bcv.ch|#007a53|BCV
Banque Cantonale de Genève|bcge.ch|#d2001e|BCGE
Zürcher Kantonalbank|zkb.ch|#003cd3|ZKB
Swissquote|swissquote.com|#fa5b35|
Yuh|yuh.com|#ff4b8b|
Neon|neon-free.ch|#00c8c8|
Royaume-Uni GBP
HSBC|hsbc.co.uk|#db0011|
Barclays|barclays.co.uk|#00aeef|
Lloyds Bank|lloydsbank.com|#006a4d|Lloyds
NatWest|natwest.com|#42145f|
Nationwide|nationwide.co.uk|#002878|
Halifax|halifax.co.uk|#005eb8|
Monzo|monzo.com|#ff4f40|
Starling Bank|starlingbank.com|#6935d3|Starling
Chase UK|chase.co.uk|#117aca|
Vanguard|vanguardinvestor.co.uk|#c20029|
Pays nordiques -
Nordea|nordea.com|#0000a0|
SEB|seb.se|#45b400|
Swedbank|swedbank.com|#ee7023|
Handelsbanken|handelsbanken.com|#005fa5|
Danske Bank|danskebank.com|#003755|
DNB|dnb.no|#007272|
Klarna|klarna.com|#ffa8cd|
Lunar|lunar.app|#1b1b1b|
États-Unis USD
Chase|chase.com|#117aca|JPMorgan Chase
Bank of America|bankofamerica.com|#e31837|BofA
Wells Fargo|wellsfargo.com|#d71e28|
Citi|citi.com|#056dae|Citibank
Capital One|capitalone.com|#004977|
American Express|americanexpress.com|#006fcf|Amex
Charles Schwab|schwab.com|#00a0df|Schwab
Fidelity|fidelity.com|#368727|
Robinhood|robinhood.com|#00a806|
Ally|ally.com|#650360|Ally Bank
SoFi|sofi.com|#00a2c7|
Mercury|mercury.com|#1c1c28|
Canada CAD
RBC|rbc.com|#0051a5|Royal Bank of Canada
TD|td.com|#008a00|TD Bank
Scotiabank|scotiabank.com|#ec111a|
BMO|bmo.com|#0079c1|
CIBC|cibc.com|#c41f3e|
Desjardins|desjardins.com|#00874e|
Banque Nationale du Canada|bnc.ca|#e41c23|BNC
Wealthsimple|wealthsimple.com|#32302f|
Tangerine|tangerine.ca|#f28500|
Asie -
Bangkok Bank|bangkokbank.com|#1e4598|
Kasikornbank|kasikornbank.com|#138f2d|KBank
SCB|scb.co.th|#4e2e7f|Siam Commercial Bank
Krungthai|krungthai.com|#1ba5e1|
DBS|dbs.com|#e60000|
OCBC|ocbc.com|#e1251b|
UOB|uobgroup.com+uob.com.sg|#0b3b8c|
BCA|bca.co.id|#0060af|
Bank Mandiri|bankmandiri.co.id|#003d79|Mandiri
MUFG|mufg.jp+bk.mufg.jp|#e60000|
Sony Bank|sonybank.net|#1b1b1b|
Rakuten Bank|rakuten-bank.co.jp|#bf0000|
ICBC|icbc.com.cn|#c7000b|
HDFC Bank|hdfcbank.com+hdfcbank.bank.in|#004b8d|
ICICI Bank|icicibank.com|#ae282e|
Afrique et Amérique du Sud -
Attijariwafa Bank|attijariwafabank.com|#f39200|
Bank of Africa|bankofafrica.ma|#0a4f9e|
Ecobank|ecobank.com|#005b82|
Standard Bank|standardbank.co.za|#0033a1|
Nubank|nubank.com.br|#820ad1|
Itaú|itau.com.br|#ec7000|
Bradesco|banco.bradesco|#cc092f|
Mercado Pago|mercadopago.com|#00a1e4|`;
  const cle = s => K.simple(s).replace(/œ/g, 'oe').replace(/[^a-z0-9]/g, ''), LISTE = []; let pays, devise;
  for (const l of TEXTE.trim().split('\n')) if (!l.includes('|')) { const i = l.lastIndexOf(' '); pays = l.slice(0, i); devise = l.slice(i + 1).replace('-', ''); } /* devise : seulement là où elle est évidente */ else { const [nom, sites, couleur, autres] = l.split('|'); LISTE.push({ id: cle(nom), nom, site: sites.split('+')[0], sites: sites.split('+'), couleur, pays, devise, cles: [nom, ...autres.split(',').filter(Boolean)].map(cle) }); }
  const EXACT = new Map(); for (const b of LISTE) for (const k of b.cles) if (!EXACT.has(k)) EXACT.set(k, b);
  // « Boursorama », « BOURSO », « Crédit Agricole Normandie », « Banque BNP » : on cherche le nom entier, puis sans le mot banque, puis un début de nom assez long pour être sûr.
  const vus = new Map();
  function trouver(nom) {
    if (vus.has(nom)) return vus.get(nom); const n = cle(nom), mots = K.simple(nom).split(' ');
    const r = EXACT.get(n) || EXACT.get(cle(mots.filter(m => !['banque', 'bank', 'banco', 'la', 'le'].includes(m)).join(''))) || LISTE.flatMap(b => b.cles.filter(k => k.length >= 5 && mots.some((_, i) => cle(mots.slice(0, i + 1).join('')) === k)).map(k => [k.length, b])).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
    vus.set(nom, r); return r;
  }
  function chercher(q, max = 8) { const n = cle(q); if (!n) return []; const note = b => Math.min(...b.cles.map(k => k === n ? 0 : k.startsWith(n) ? 1 : k.includes(n) && n.length > 3 ? 2 : 9)); return LISTE.map((b, i) => [note(b), i, b]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map(x => x[2]); }

  // Couleurs : la même teinte, foncée juste ce qu'il faut pour se lire sur fond blanc.
  const rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hexa = t => '#' + t.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const lum = t => t.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0), contraste = c => 1.05 / (lum(rvb(c)) + .05);
  const lisible = (c, min = 3) => { let t = rvb(c); for (let i = 0; i < 60 && contraste(hexa(t)) < min; i++) t = t.map(x => x * .95); return hexa(t); };
  const teinteDe = c => { const [r, g, b] = rvb(c), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return d < 30 ? null : 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4); };
  // Couleur d'une banque : celle de la liste si elle va avec son logo, sinon celle mesurée sur le logo.
  function accorder(prevue, mesuree) { const a = teinteDe(prevue), b = mesuree ? teinteDe(mesuree) : null; if (b === null) return prevue; const t = rvb(mesuree), M = Math.max(...t); if ((M - Math.min(...t)) / M < .65) return prevue; /* teinte terne : mélange de deux couleurs, pas la bonne */ const e = a === null ? 360 : Math.abs(a - b); return Math.min(e, 360 - e) <= 25 && a !== null ? prevue : mesuree; }
  // Couleur principale d'une image : la teinte vive la plus présente ; à défaut, le ton sombre. p : octets [r, v, b, a…].
  function dominante(p) {
    const T = Array.from({ length: 24 }, () => [0, 0, 0, 0, 0]); let sombre = 0, n = 0;
    for (let i = 0; i < p.length; i += 4) { const [r, g, b, a] = [p[i], p[i + 1], p[i + 2], p[i + 3]]; if (a < 128) continue; n++; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (M < 60) sombre++; if (d < 45 || d / M < .3) continue; const teinte = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4, x = T[Math.floor(teinte * 4) % 24], p2 = d * d; x[0]++; x[1] += r * p2; x[2] += g * p2; x[3] += b * p2; x[4] += p2; }
    const g = T.reduce((a, b) => b[0] > a[0] ? b : a); return !n ? null : g[0] > n * .04 ? hexa(g.slice(1, 4).map(x => x / g[4])) : sombre > n * .1 ? '#1b1b1b' : null;
  }
  return { LISTE, trouver, chercher, lisible, contraste, accorder, dominante, cle };
});
