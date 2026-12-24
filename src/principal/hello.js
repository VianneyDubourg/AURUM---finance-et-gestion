// Windows Hello, sans module natif. Hello confirme la personne ; la clé du fichier, elle, est gardée chiffrée par Windows pour cette session.
const { execFile } = require('node:child_process'), path = require('node:path'), { app, safeStorage } = require('electron');
const script = () => app.isPackaged ? path.join(process.resourcesPath, 'hello.ps1') : path.join(__dirname, '../../construction/hello.ps1');
function lancer(fenetre, action, message = '') {
  if (process.platform !== 'win32') return Promise.resolve('Absent');
  const b = fenetre.getNativeWindowHandle(), h = (b.length === 8 ? b.readBigUInt64LE() : BigInt(b.readUInt32LE())).toString();
  const a = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script(), '-Action', action, '-Hwnd', h]; if (message) a.push('-MessageB64', Buffer.from(message, 'utf8').toString('base64'));
  return new Promise(ok => execFile(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe'), a, { windowsHide: true, timeout: 120000 }, (e, s) => ok(e ? 'Error' : s.trim())));
}
let dispo; const disponible = async f => { dispo ??= await lancer(f, 'check'); if (dispo === 'Error') { const d = dispo; dispo = undefined; return d === 'Available'; } return dispo === 'Available' && safeStorage.isEncryptionAvailable(); };
const confirmer = async (f, m) => { if (f.isMinimized()) f.restore(); f.show(); f.focus(); return await lancer(f, 'verify', m) === 'Verified'; };
module.exports = { disponible, confirmer, garder: (cle, qui) => safeStorage.encryptString(`${qui}|${cle.toString('base64')}`).toString('base64'), rendre: (s, qui) => { const [q, c] = safeStorage.decryptString(Buffer.from(s, 'base64')).split('|'); if (q !== qui) throw new Error('Windows Hello est à réactiver dans les réglages.'); return Buffer.from(c, 'base64'); } };
