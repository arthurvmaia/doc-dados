/* Duas abas e navegação durante o envio: só sai o que foi aprovado, na conta aprovada, uma vez só. Uso: node testes/abas.e2e.js */
const a = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('../tela/node_modules/playwright-core'), falso = require('./confluence-falso.js');
const { cliente } = require('../confluence.js'), { criar } = require('../criar-arvore.js'), srv = require('../servidor.js'), foto = n => path.join(__dirname, '../_provas', n);
(async () => {
  const f = await falso(), env = { CONFLUENCE_SITE: f.site, CONFLUENCE_GATEWAY: f.site, CONFLUENCE_DADOS: fs.mkdtempSync(path.join(os.tmpdir(), 'dd-')), CONFLUENCE_EMAIL: '', CONFLUENCE_TOKEN: '' }; process.env.CONFLUENCE_DADOS = env.CONFLUENCE_DADOS;
  await criar(true, cliente({ ...env, CONFLUENCE_EMAIL: 'eu@x.com', CONFLUENCE_TOKEN: 'tok' }), () => {}); const n0 = f.b.pg.length, s = srv.criar({ env }); await new Promise(k => s.listen(0, '127.0.0.1', k));
  const u = 'http://127.0.0.1:' + s.address().port, br = await chromium.launch({ channel: 'chrome' }), cx = await br.newContext({ viewport: { width: 1440, height: 900 } }), ok = m => console.log('ok  ' + m), A = await cx.newPage(); A.setDefaultTimeout(8000);
  const entra = (p, email) => p.evaluate(async e => (await fetch('/api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, token: 'tok' }) })).status, email), aprova = () => A.getByText('Revisei e aprovo').click();
  try {
    await A.goto(u); a.equal(await entra(A, 'eu@x.com'), 200); await A.reload(); await A.getByRole('button', { name: 'Ingestão', exact: true }).waitFor(); a.ok(await A.locator('#time').isVisible()); await A.waitForTimeout(200); await A.screenshot({ path: foto('9-inicio.png') });
    await A.getByRole('button', { name: 'Ingestão', exact: true }).click(); await A.fill('#c-assunto', 'Primeiro'); await A.click('#revisar-publicar'); await A.getByText('parece ser o exemplo').waitFor(); await aprova();
    const B = await cx.newPage(); B.setDefaultTimeout(8000); await B.goto(A.url()); await B.waitForSelector('#c-assunto');
    await B.fill('#c-assunto', 'Texto que ninguem aprovou'); await A.getByText('O texto ou a conta mudou').waitFor(); a.ok(await A.locator('#publicar').isDisabled()); a.equal(f.b.pg.length, n0); ok('texto mudou em outra aba: a aprovação cai');
    await aprova(); await entra(B, 'outra@x.com'); await A.click('#publicar'); await A.getByText('A conta mudou desde a revisão').waitFor(); a.equal(f.b.pg.length, n0); await A.getByText('Será publicada em nome de Outra Pessoa').waitFor(); a.ok(await A.locator('#publicar').isDisabled()); ok('conta mudou em outra aba: não publica, mostra a conta nova e pede para aprovar de novo');
    await entra(B, 'eu@x.com'); await B.close(); await A.reload(); await A.click('#revisar-publicar'); await aprova();
    f.b.demora = 250; await A.click('#publicar'); await A.goBack(); await A.waitForTimeout(80); await A.goForward(); await A.waitForSelector('#c-assunto'); f.b.demora = 0; await A.waitForSelector('#abrir-pagina'); a.ok(await A.locator('#c-assunto').isDisabled()); a.equal(f.b.pg.length, n0 + 1);
    await A.reload(); await A.waitForSelector('#abrir-pagina'); ok('sair e voltar durante o envio: a doc fica publicada e travada, uma página só');
  } catch (e) { console.log('FALHOU', e.stack.split('\n').slice(0, 9).join('\n')); await A.screenshot({ path: foto('falha-abas.png') }); process.exitCode = 1; } finally { await br.close(); s.close(); f.s.close(); }
})();
