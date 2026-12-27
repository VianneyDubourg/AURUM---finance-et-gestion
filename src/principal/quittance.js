// Quittances et reçus de loyer. Une quittance seulement si le mois est payé en entier, sinon un simple reçu. Tout se fabrique sur l'ordinateur.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), K = require('../commun/calcul');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nomMois = m => K.dateLongue(m + '-01').replace(/^1er /, ''), deMois = m => (/^[aeiou]/.test(nomMois(m)) ? 'd’' : 'de ') + nomMois(m);
const entrees = (D, c, bien) => Object.entries(D.liste(c)).filter(([, x]) => x.bien === bien);

// Ce que contient le document d'un mois. manque : ce qu'il faut noter avant. fait : déjà fabriqué, avec les mêmes informations.
function preparer(D, bail, mois, auj) {
  const b = D.lire('baux', bail), x = b && D.lire('biens', b.bien); if (!x) throw new Error('Ce bail n’existe plus.');
  const s = K.suiviLoyers(x, entrees(D, 'baux', b.bien), entrees(D, 'recettes', b.bien), auj).baux.find(y => y.id === bail), m = s.mois.find(y => y.mois === mois); if (!m) throw new Error('Ce mois n’est pas dans le bail.');
  if (!(m.recu > 0) || !(m.du > 0)) throw new Error('Rien n’a été reçu pour ce mois : il n’y a ni quittance ni reçu à faire.');
  const entier = !m.reste, fin = K.plus(K.plusMois(mois + '-01', 1), -1), v = { entier, bien: b.bien, bail, mois, bailleur: x.bailleur, adresseBailleur: x.adresseBailleur, locataire: b.locataire, adresse: x.adresse, devise: x.devise, loyer: Math.round((m.du - m.charges) * 100) / 100, charges: m.charges, total: m.du, recu: m.recu, reste: m.reste, trop: m.trop,
    du: b.debut > mois + '-01' ? b.debut : mois + '-01', au: b.depart < fin ? b.depart : fin, paiements: s.R.map(e => e[1]).filter(r => r.mois === mois).sort((p, q) => p.date < q.date ? -1 : p.date > q.date ? 1 : p.montant - q.montant).map(r => ({ date: r.date, montant: r.montant, libelle: r.libelle })) };
  const id = entier ? `q_${bail}_${mois}` : `r_${bail}_${mois}_${Math.round(m.recu * 100)}`, empreinte = crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16), doc = D.lire('documents', id);
  return { ...v, id, empreinte, titre: entier ? 'Quittance de loyer' : 'Reçu de paiement partiel', manque: ['bailleur', 'adresseBailleur', 'locataire', 'adresse'].filter(k => !v[k]), fait: doc ? { date: doc.date, pareil: doc.empreinte === empreinte } : null, perimee: !entier && !!D.lire('documents', `q_${bail}_${mois}`), mail: b.accordMail && b.mail ? b.mail : null };
}

let police; const laPolice = () => police ||= fs.readFileSync(path.join(__dirname, '../ecran/police/hanken-grotesk-latin-wght-normal.woff2')).toString('base64');
function page(v, date) {
  const f = n => h(K.format(n, v.devise)), J = d => h(K.dateLongue(d)), ligne = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`;
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><title>${h(v.titre)} ${h(deMois(v.mois))}</title><style>@font-face{font-family:H;src:url(data:font/woff2;base64,${laPolice()}) format("woff2");font-weight:100 900}
@page{size:A4;margin:22mm 20mm}*{box-sizing:border-box;margin:0}body{font:400 11pt/1.55 H,Arial,sans-serif;color:#0e1a2f;overflow-wrap:anywhere}h1{font-size:22pt;font-weight:650;line-height:1.2;margin:16mm 0 1mm}.mois{font-size:13pt;color:#56627a}.gens{display:flex;justify-content:space-between;gap:14mm}.gens div{flex:1;min-width:0}.gens div+div{text-align:right}small{display:block;font-size:9pt;color:#56627a}b{font-weight:600}.texte{margin:9mm 0 7mm}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td{padding:2.6mm 0;border-bottom:.25mm solid #d9dfe9;vertical-align:top}td+td{text-align:right;white-space:nowrap;padding-left:8mm}.total td{font-weight:650;font-size:12.5pt;border-bottom:.5mm solid #0e1a2f}h2{font-size:12pt;font-weight:600;margin:9mm 0 1mm}.fin{margin-top:12mm;break-inside:avoid}.note{margin-top:12mm;font-size:9pt;color:#56627a;break-inside:avoid}</style>
<div class="gens"><div><small>Bailleur</small><b>${h(v.bailleur)}</b><br>${h(v.adresseBailleur)}</div><div><small>Locataire</small><b>${h(v.locataire)}</b><br>${h(v.adresse)}</div></div>
<h1>${h(v.titre)}</h1><p class="mois">${h(nomMois(v.mois)[0].toUpperCase() + nomMois(v.mois).slice(1))}</p>
<p class="texte">${h(v.bailleur)} déclare avoir reçu la somme de <b>${f(v.entier ? v.total : v.recu)}</b> ${v.entier ? 'pour le loyer et les charges' : 'en paiement partiel du loyer et des charges'} du logement situé ${h(v.adresse)}, loué par ${h(v.locataire)}, pour la période du ${J(v.du)} au ${J(v.au)}${v.entier ? ', et en donne quittance, sous réserve de tous ses droits' : '. Ce reçu ne vaut pas quittance pour le mois entier'}.</p>
<table>${ligne('Loyer hors charges', f(v.loyer)) + ligne('Charges', f(v.charges)) + ligne('Total du mois', f(v.total), 'total')}</table>
<h2>${v.paiements.length > 1 ? 'Paiements reçus' : 'Paiement reçu'}</h2><table>${v.paiements.map(p => ligne(`Le ${J(p.date)}<small>${h(p.libelle)}</small>`, f(p.montant))).join('')}${v.paiements.length > 1 ? ligne('Total reçu', f(v.recu)) : ''}${v.reste ? ligne('Reste à payer', f(v.reste), 'total') : ''}${v.trop ? ligne('Reçu en plus du total du mois', f(v.trop)) : ''}</table>
<p class="fin">Émis le ${J(date)}<br><b>${h(v.bailleur)}</b></p><p class="note">${v.entier ? 'Cette quittance annule tous les reçus donnés avant pour le même mois. Elle est gratuite et à conserver.' : 'Ce reçu est gratuit et à conserver. Une quittance sera donnée quand le mois sera payé en entier.'}</p></html>`;
}
const nomFichier = v => `${v.entier ? 'Quittance' : 'Reçu'} ${v.mois} ${v.locataire}`;
const lettre = (v, bailleur) => ({ sujet: `${v.entier ? 'Quittance de loyer' : 'Reçu de paiement'} ${deMois(v.mois)}`, corps: `Bonjour ${v.locataire},\r\n\r\nVoici ${v.entier ? 'la quittance de loyer' : 'le reçu de paiement partiel'} ${deMois(v.mois)}, en pièce jointe.\r\n\r\nCordialement,\r\n${bailleur}` });
module.exports = { deMois, preparer, page, nomFichier, lettre };
