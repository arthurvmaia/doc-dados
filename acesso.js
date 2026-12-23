/* Guarda o acesso de quem marcou "Lembrar neste computador". O Windows cifra (DPAPI): só a mesma pessoa, no mesmo computador, abre.
   Fica fora do projeto, em %LOCALAPPDATA%\doc-dados. Em outro sistema a opção não aparece, e o acesso vale só com a janela aberta. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ps = (op, texto) => {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd().Trim()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${op}($b,$null,'CurrentUser'))`], { input: texto, encoding: 'utf8', timeout: 20000, windowsHide: true });
  if (r.status !== 0 || !r.stdout.trim()) throw new Error('cifra indisponível'); return r.stdout.trim();
};
function acesso(dir = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'doc-dados')) {
  if (process.platform !== 'win32' || !dir) return null;
  const arq = path.join(dir, 'acesso');
  return {
    ler() { if (!fs.existsSync(arq)) return null; try { const j = JSON.parse(Buffer.from(ps('Unprotect', fs.readFileSync(arq, 'utf8')), 'base64').toString('utf8')); return j.email && j.token ? j : null; } catch { return null; } },
    gravar({ email, token }) { const c = ps('Protect', Buffer.from(JSON.stringify({ email, token })).toString('base64')); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(arq, c); },
    apagar() { fs.rmSync(arq, { force: true }); }
  };
}
module.exports = { acesso };
