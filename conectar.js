/* Conecta a ferramenta ao Confluence com a conta de quem está rodando: confere o acesso, mostra a árvore,
   cria se a pessoa confirmar e abre a tela. O token fica só na memória deste processo. Uso: node conectar.js */
const readline = require('readline'), N = require('./nucleo.js'), { cliente, Aviso } = require('./confluence.js'), { criar } = require('./criar-arvore.js');
const pergunta = t => new Promise(r => { const l = readline.createInterface({ input: process.stdin, output: process.stdout }); l.question(t, x => { l.close(); r(x.trim()); }); });
const segredo = t => new Promise((ok, no) => {
  const e = process.stdin; let s = ''; process.stdout.write(t); e.setRawMode(true); e.resume(); e.setEncoding('utf8');
  const fim = () => { e.setRawMode(false); e.pause(); e.off('data', f); process.stdout.write('\n'); };
  const f = p => { for (const c of p.replace(/\x1b\[20[01]~/g, '')) { if (c === '\r' || c === '\n') { fim(); return ok(s.trim()); } if (c === '\x03') { fim(); return no(new Aviso('Cancelado.')); } if (c === '\b' || c === '\x7f') s = s.slice(0, -1); else if (c >= ' ') s += c; } };
  e.on('data', f);
});
async function conectar({ env = process.env, log = console.log, perguntar = pergunta, esconder = segredo } = {}) {
  const e = { ...env };
  log('Conectar ao Confluence\n');
  if (!e.CONFLUENCE_EMAIL) e.CONFLUENCE_EMAIL = await perguntar('E-mail da sua conta Atlassian: ');
  if (!e.CONFLUENCE_TOKEN) { log('Crie um token em https://id.atlassian.com/manage-profile/security/api-tokens'); e.CONFLUENCE_TOKEN = await esconder('Cole o token (não aparece na tela) e aperte Enter: '); }
  const c = cliente(e); if (!c) throw new Aviso('Faltou o e-mail ou o token.');
  let r = await c.conferir();
  log(`\nAcesso certo. Espaço ${N.P.raiz.espaco}, pasta "${r.pasta}".`);
  if (r.pode === false) throw new Aviso('Sua conta lê o espaço, mas não pode criar páginas. Peça a permissão de criar a quem administra o espaço.');
  if (r.pode === null) log('Não deu para confirmar a permissão de criar. Se faltar, a criação avisa.');
  log(r.filhos.length ? 'Já existe na pasta: ' + r.filhos.join(', ') : 'A pasta está vazia.');
  // A subpasta é criada à mão. Com outro nome, ou em outro lugar do espaço, o link resolve.
  const sub = () => r.itens.find(i => i.chave === '_raiz');
  if (sub() && !sub().achado) {
    log(`\nNão achei a subpasta "${sub().nome}" dentro de "${r.pasta}".`);
    const id = ((await perguntar('Crie a subpasta no Confluence, abra e cole aqui o link dela (Enter para sair): ')).match(/\/folder\/(\d+)/) || [])[1];
    if (!id) throw new Aviso('Sem o link da subpasta não dá para continuar. Nada foi criado.');
    if (id === N.P.raiz.pastaId) throw new Aviso(`Esse é o link de "${r.pasta}". Abra a subpasta e copie o link dela. Nada foi criado.`);
    const f = await c.api('GET', '/api/v2/folders/' + id); if (f.spaceId && String(f.spaceId) !== String(r.espaco)) throw new Aviso(`Essa pasta não é do espaço ${N.P.raiz.espaco}. Nada foi criado.`);
    c.arvore.mudar(s => { s.pastas = { ...s.pastas, _raiz: String(f.id) }; }); r = await c.conferir();
  }
  if (sub()) log(`Subpasta da documentação: "${sub().achado.title}".`);
  // Guarda onde está o que já existe: se alguém renomear depois, a árvore não duplica.
  if (r.itens.some(i => i.achado)) c.arvore.mudar(s => { for (const i of r.itens) if (i.achado) { const k = i.tipo === 'pasta' ? 'pastas' : 'produtos'; s[k] = { ...s[k], [i.chave]: i.achado.id }; } });
  const falta = r.itens.filter(i => !i.achado), arq = r.itens.filter(i => i.achado && i.achado.status === 'archived');
  if (arq.length) log('\nArquivadas (restaure no Confluence para usar): ' + arq.map(i => i.nome).join(', '));
  if (!falta.length) log('A árvore já está completa.');
  else {
    if (r.itens.some(i => i.achado && i.chave !== '_raiz')) log('\nATENÇÃO: parte da árvore já existe. Se alguém renomeou ou moveu páginas, atualize o repositório (git pull) antes: o arquivo dados/arvore.json diz onde elas estão.');
    log(`\nSerá criado em "${sub() ? sub().achado.title : r.pasta}" (${falta.filter(i => i.tipo === 'pasta').length} pastas e ${falta.filter(i => i.tipo === 'produto').length} páginas). O que já existe não muda.`);
    falta.forEach(i => log((i.tipo === 'pasta' ? '  ' : '    ') + i.nome));
    if ((await perguntar('\nTodos com acesso ao espaço vão ver. Digite CRIAR para criar, ou Enter para pular: ')) === 'CRIAR') { await criar(true, c, log); log('Mande o arquivo dados\\arvore.json para quem cuida da ferramenta: é ele que evita duplicar a árvore no computador dos colegas.'); }
    else log('Nada foi criado. Sem a página do produto, não dá para publicar.');
  }
  return e;
}
// Confere a porta ANTES de pedir o token: com a ferramenta já aberta, tudo seria feito e a tela não abriria.
const portaLivre = () => new Promise((ok, no) => { const p = +process.env.PORTA || 4747, s = require('net').createServer(); s.once('error', () => no(new Aviso(`A ferramenta já está aberta (porta ${p}). Feche a janela do ABRIR.cmd e rode de novo. O que você preencheu continua salvo.`))); s.listen(p, '127.0.0.1', () => s.close(ok)); });
module.exports = { conectar, portaLivre };
if (require.main === module) {
  if (!process.stdin.isTTY && !(process.env.CONFLUENCE_EMAIL && process.env.CONFLUENCE_TOKEN)) { console.error('Rode num terminal, ou defina CONFLUENCE_EMAIL e CONFLUENCE_TOKEN.'); process.exit(1); }
  portaLivre().then(() => conectar()).then(env => { console.log(''); require('./servidor.js').abrir({ env }); }).catch(e => { console.error('\n' + (e.aviso ? e.message : 'Erro inesperado na ferramenta. Mande esta linha a quem cuida dela: ' + e.message)); process.exitCode = 1; });
}
