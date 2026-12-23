/* Servidor local, só nesta máquina (127.0.0.1), sem dependência. Uso: node servidor.js */
const http = require('http'), fs = require('fs'), path = require('path'), { cliente, publicar, Aviso } = require('./confluence.js'), { acesso } = require('./acesso.js'), N = require('./nucleo.js');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const LIVRES = new Set(['/index.html', '/nucleo.js', '/fluxograma.js', '/contexto.js', '/dados/templates.js', '/dados/produtos.js', '/exemplos/exemplos.js', '/marca/compass-uol.png', '/marca/vivo-fundo.png']);
/* Sessão de quem está usando: a conta dela, só na memória deste processo. "Lembrar" passa pelo acesso.js. */
function criar(opcoes = {}) {
  const base = opcoes.env || process.env, guardado = opcoes.acesso || null;
  let sessao = null, inicio = null, vez = 0;   // vez: um login que termina depois de Sair, ou de outro login, não vale mais
  const abrirSessao = async (email, token) => {
    const minha = vez;
    const c = cliente({ ...base, CONFLUENCE_EMAIL: email, CONFLUENCE_TOKEN: token }); if (!c) throw new Aviso('Preencha o e-mail e o token.');
    const eu = await c.eu(); let aviso = null;
    // Entrar e poder publicar são coisas diferentes: diz na hora, não só depois de preencher tudo.
    try { if ((await c.permissao()) === false) aviso = 'Sua conta lê o espaço, mas não pode criar páginas. Peça a permissão de criar a quem administra o espaço.'; } catch (e) { if (!e.aviso || e.status === 401) throw e; aviso = e.message; }
    if (minha !== vez) return false;
    sessao = { c, nome: eu.nome, email, aviso }; return true;
  };
  const texto = x => typeof x === 'string' ? x.trim() : '';
  const entrar = async d => {
    vez++; const valeu = await abrirSessao(texto(d.email), texto(d.token)); inicio = Promise.resolve(); let lembrou = null;
    if (guardado && valeu) try { if (d.lembrar === true) guardado.gravar({ email: texto(d.email), token: texto(d.token) }); else guardado.apagar(); } catch { lembrou = 'Você entrou, mas não deu para lembrar o acesso neste computador.'; }
    return { ...await estado(), lembrou };
  };
  // Na primeira consulta, entra com o acesso do CONECTAR.cmd ou com o que ficou lembrado.
  const estado = async () => {
    let erro = null;
    if (!inicio) inicio = (async () => { const x = base.CONFLUENCE_EMAIL && base.CONFLUENCE_TOKEN ? { email: base.CONFLUENCE_EMAIL, token: base.CONFLUENCE_TOKEN } : guardado && guardado.ler(); if (x) await abrirSessao(x.email, x.token); })();
    try { await inicio; } catch (e) { if (!e.aviso) throw e; erro = e.message; if (e.status !== 401) inicio = null; }
    return { entrou: !!sessao, nome: sessao && sessao.nome, email: sessao && sessao.email, aviso: sessao && sessao.aviso, podeLembrar: !!guardado, erro: sessao ? null : erro };
  };
  return http.createServer((q, r) => {
    const json = (s, o) => { if (r.headersSent || r.destroyed) return; r.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8' }); r.end(JSON.stringify(o)); };
    responder(q, r, json).catch(e => { console.error(e.code === 'ECONNRESET' || q.aborted ? 'A tela desistiu do pedido.' : e); json(500, { erro: 'Erro inesperado na ferramenta. Veja a janela preta.' }); });
  });
  async function responder(q, r, json) {
    const local = /^(127\.0\.0\.1|localhost)(:\d+)?$/, o = q.headers.origin;
    if (!local.test(q.headers.host || '') || (o && o !== 'http://' + q.headers.host)) return json(403, { erro: 'Só aceita acesso desta máquina.' });
    const u = q.url.split('?')[0];
    if (q.method === 'GET' && u === '/api/estado') return json(200, await estado());
    // Token sem a permissão de busca não derruba o login: a tela só avisa que não deu para listar.
    if (q.method === 'GET' && u === '/api/minhas') { if (!sessao) return json(401, { erro: 'Entre com a sua conta.' }); try { return json(200, { docs: await sessao.c.minhas() }); } catch (e) { if (!e.aviso) throw e; return json(502, { erro: e.message }); } }
    if (q.method === 'POST' && ['/api/publicar', '/api/entrar', '/api/sair'].includes(u)) {
      if (!/^application\/json/.test(q.headers['content-type'] || '')) return json(415, { erro: 'Formato inválido.' });
      const partes = []; let n = 0; for await (const p of q) { if ((n += p.length) > 6e6) return json(413, { erro: 'Documento grande demais.' }); partes.push(p); }
      let d; try { d = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { return json(400, { erro: 'Formato inválido.' }); }
      if (!d || typeof d !== 'object') return json(400, { erro: 'Formato inválido.' });
      let usada = null;
      try {
        if (u === '/api/entrar') return json(200, await entrar(d));
        if (u === '/api/sair') { vez++; sessao = null; inicio = Promise.resolve(); if (guardado) guardado.apagar(); return json(200, await estado()); }
        if (!inicio) await estado();
        usada = sessao;
        // Só sai o que a pessoa aprovou, na conta que ela viu: outra aba pode ter trocado a conta ou o texto.
        if (usada) { const a = d.aprovado || {}, g = N.gerar(d, usada.nome); if (!g.erros.length) {
          if (a.email !== usada.email) return json(409, { erro: 'A conta mudou desde a revisão. Confira o nome, aprove de novo e publique.' });
          if (a.titulo !== g.titulo || a.storage !== g.storage) return json(409, { erro: 'O texto mudou desde a revisão. Recarregue a página, revise e aprove de novo. Se continuar, feche a janela preta e abra o ABRIR.cmd outra vez.' }); } }
        const png = typeof d.imagem === 'string' && d.imagem.length < 4e6 ? Buffer.from(d.imagem, 'base64') : null, ehPng = !!png && png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        return json(200, await publicar(d, usada && usada.c, ehPng ? png : null));
      } catch (e) {
        if (!e.aviso) throw e;
        if (e.status === 401 && usada && sessao === usada) sessao = null;   // token vencido ou revogado: a tela pede para entrar de novo
        return json(e.status === 401 ? 401 : e.erros ? 422 : 502, { erro: e.message, link: e.link, erros: e.erros, minha: e.minha });
      }
    }
    const f = u === '/' ? '/index.html' : u;
    if (q.method !== 'GET' || !LIVRES.has(f)) return json(404, { erro: 'Não encontrado.' });
    r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }); r.end(fs.readFileSync(path.join(__dirname, f)));
  }
}
function abrir(opcoes, porta = +process.env.PORTA || 4747) {
  const s = criar({ acesso: acesso(), ...opcoes }), u = 'http://127.0.0.1:' + porta;
  s.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `A porta ${porta} já está em uso. Feche a outra janela da ferramenta e tente de novo.` : e); process.exit(1); });
  s.listen(porta, '127.0.0.1', () => { console.log(`Aberto em ${u}\nDeixe esta janela aberta. Para encerrar: Ctrl+C.`); if (process.platform === 'win32' && !process.env.SEM_NAVEGADOR) require('child_process').spawn('cmd', ['/c', 'start', '', u], { stdio: 'ignore', detached: true }).unref(); });
}
module.exports = { criar, abrir };
if (require.main === module) abrir();
