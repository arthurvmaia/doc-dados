/* Cria a árvore de áreas (pastas) e produtos (páginas). Sem --aplicar, só mostra. Pode rodar de novo, inclusive depois de cair no meio: cria só o que falta. */
const N = require('./nucleo.js'), { cliente, Aviso } = require('./confluence.js');
const plano = () => N.P.areas.map(a => ({ pasta: 'Dados: ' + a.nome, produtos: N.P.produtos.filter(p => p.area === a.id) }));
const corpo = nome => `<p>Documentação de dados de ${nome.replace(/&/g, '&amp;').replace(/</g, '&lt;')}. As páginas começam pelo tipo de documentação, então as parecidas ficam juntas.</p><ac:structured-macro ac:name="children"><ac:parameter ac:name="sort">title</ac:parameter></ac:structured-macro>`;
async function criar(aplicar, c = cliente(), log = console.log) {
  let novos = 0, tinha = 0; const raiz = N.P.raiz;
  if (!aplicar) { log(raiz.nome + (raiz.subpasta ? ' > ' + raiz.subpasta : '')); for (const a of plano()) { log('  ' + a.pasta); a.produtos.forEach(p => log('    ' + N.nomePagina(p))); } log('\nNada foi criado. Para criar: node conectar.js'); return { novos, tinha }; }
  if (!c) throw new Aviso('Defina CONFLUENCE_EMAIL e CONFLUENCE_TOKEN antes.');
  const esp = await c.espacoId(), pastas = {};
  for (const i of await c.situacao(esp)) {
    const onde = i.tipo === 'pasta' ? 'pastas' : 'produtos'; let x = i.achado;
    if (x) tinha++;
    else {
      if (i.chave === '_raiz') throw new Aviso(`Crie a subpasta "${i.nome}" dentro de "${raiz.nome}" no Confluence e rode o CONECTAR.cmd de novo.`);
      x = i.tipo === 'pasta' ? await c.api('POST', '/api/v2/folders', { spaceId: esp, title: i.nome, parentId: pastas._raiz || raiz.pastaId })
        : await c.api('POST', '/api/v2/pages', { spaceId: esp, status: 'current', title: i.nome, parentId: pastas[i.area], body: { representation: 'storage', value: corpo(N.produto(i.chave).nome) } });
      if (!x.id) throw new Aviso(`O Confluence não confirmou a criação de "${i.nome}". Rode de novo: só o que faltar será criado.`);
      novos++; log('criada  ' + i.nome);
    }
    if (i.tipo === 'pasta') pastas[i.chave] = x.id;
    c.arvore.mudar(s => { s[onde] = { ...s[onde], [i.chave]: x.id }; });   // grava a cada item: se cair no meio, o próximo sabe onde parou
  }
  log(`Criadas agora: ${novos}. Já existiam: ${tinha}.`); return { novos, tinha };
}
module.exports = { criar, plano };
if (require.main === module) criar(process.argv.includes('--aplicar')).catch(e => { console.error(e.aviso ? e.message : e); process.exitCode = 1; });
