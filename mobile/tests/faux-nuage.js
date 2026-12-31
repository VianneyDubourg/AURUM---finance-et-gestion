// Un faux Nextcloud, juste assez pour essayer la connexion, la recherche et les écritures en même temps.
const http = require('node:http'), crypto = require('node:crypto');
module.exports = async (port = 0) => {
  const N = { fichiers: new Map(), dossiers: new Set(), refuser: null, jeton: 'clé-du-téléphone', qui: 'alex b', accepte: false, chercher: true, panne: false, avantPut: null, demandes: [], gzip: false };
  const empr = t => '"' + crypto.createHash('md5').update(t).digest('hex') + '"', lireCorps = q => new Promise(ok => { const l = []; q.on('data', x => l.push(x)); q.on('end', () => ok(Buffer.concat(l))); }), base = () => `/nc/remote.php/dav/files/${encodeURIComponent(N.qui)}/`;
  N.poser = (nom, t) => N.fichiers.set(nom, { t, etag: empr(t + Math.random()) });
  const reponse = (nom, dossier) => `<d:response><d:href>${base()}${nom.split('/').map(encodeURIComponent).join('/')}</d:href><d:propstat><d:prop><d:resourcetype>${dossier ? '<d:collection/>' : ''}</d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`, multi = l => `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">${l.join('')}</d:multistatus>`;
  const S = http.createServer(async (q, r) => {
    const brut = await lireCorps(q), corps = brut.toString('utf8'), u = new URL(q.url, 'http://x'), dire = (s, c = '', e = {}) => { r.writeHead(s, e); r.end(c); }; N.demandes.push(q.method + ' ' + u.pathname); if (N.panne) return q.socket.destroy(); const soi = `http://${q.headers.host}/nc`;
    if (u.pathname === '/nc/index.php/login/v2' && q.method === 'POST') return dire(200, JSON.stringify({ poll: { token: 'jeton', endpoint: soi + '/login/v2/poll' }, login: soi + '/login/v2/flow/abc' }));
    if (u.pathname === '/nc/login/v2/flow/abc') { N.accepte = true; return dire(200, '<title>Autoriser</title>C’est bon, reviens dans Aurum', { 'content-type': 'text/html; charset=utf-8' }); }
    if (u.pathname === '/nc/login/v2/poll') return N.accepte && corps === 'token=jeton' ? dire(200, JSON.stringify({ server: soi, loginName: 'alex@exemple.fr', appPassword: N.jeton })) : dire(404, '[]');
    if (q.headers.authorization !== 'Basic ' + Buffer.from(`alex@exemple.fr:${N.jeton}`).toString('base64')) return dire(401);
    if (u.pathname === '/nc/ocs/v2.php/cloud/user') return dire(200, JSON.stringify({ ocs: { data: { id: N.qui } } })); if (u.pathname === '/nc/ocs/v2.php/core/apppassword') { N.jeton = 'retiré'; return dire(200); }
    if (q.method === 'SEARCH') return N.chercher ? dire(207, multi([...N.fichiers.keys()].filter(f => f.endsWith('.aurum')).map(f => reponse(f)))) : dire(501);
    if (!u.pathname.startsWith(base())) return dire(404); const nom = decodeURIComponent(u.pathname.slice(base().length)), f = N.fichiers.get(nom);
    if (q.method === 'PROPFIND') { const d = nom.replace(/\/$/, ''), pre = d ? d + '/' : '', vus = new Map(); for (const k of N.fichiers.keys()) if (k.startsWith(pre)) { const [t, ...s] = k.slice(pre.length).split('/'); vus.set(pre + t + (s.length ? '/' : ''), s.length > 0); } return dire(207, multi([reponse(pre, true), ...[...vus].map(([k, z]) => reponse(k, z))])); }
    if (q.method === 'GET') { if (!f) return dire(404); if (q.headers['if-none-match'] === f.etag) return dire(304); return dire(200, f.t, { etag: N.gzip ? f.etag.slice(0, -1) + '-gzip"' : f.etag }); }
    const doc = !nom.endsWith('.aurum'), parent = nom.split('/').slice(0, -1).join('/'), la = d => !d || N.dossiers.has(d) || [...N.fichiers.keys()].some(k => k.startsWith(d + '/'));
    if (q.method === 'HEAD') return dire(f ? 200 : 404); if (q.method === 'DELETE') { N.fichiers.delete(nom); return dire(f ? 204 : 404); } if (q.method === 'MKCOL') { const d = nom.replace(/\/$/, ''); if (la(d)) return dire(405); if (!la(d.split('/').slice(0, -1).join('/'))) return dire(409); N.dossiers.add(d); return dire(201); }
    if (q.method === 'PUT' && doc) { if (N.refuser) return dire(N.refuser); if (!la(parent)) return dire(409); N.fichiers.set(nom, { t: brut, etag: empr(brut) }); return dire(f ? 204 : 201, '', { 'oc-etag': empr(brut) }); }
    if (q.method === 'PUT') { if (N.avantPut) { const g = N.avantPut; N.avantPut = null; await g(); } const g = N.fichiers.get(nom); if (q.headers['if-match'] !== g?.etag) return dire(412); N.poser(nom, corps); if (N.perdu) { N.perdu = false; return q.socket.destroy(); } return dire(204, '', { 'oc-etag': N.fichiers.get(nom).etag }); }
    dire(405);
  });
  await new Promise(ok => S.listen(port, '0.0.0.0', ok)); N.port = S.address().port; N.adresse = `http://127.0.0.1:${N.port}/nc`; N.fermer = () => { S.closeAllConnections(); S.close(); }; return N;
};
