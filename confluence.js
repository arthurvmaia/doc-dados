/* Conversa com o Confluence Cloud (API v2). Token só por variável de ambiente ou digitado, nunca em arquivo.
   CONFLUENCE_EMAIL, CONFLUENCE_TOKEN e, para teste, CONFLUENCE_SITE, CONFLUENCE_GATEWAY e CONFLUENCE_DADOS.
   Aceita os dois tipos de token da Atlassian: o clássico fala com o site; o de escopos fala com api.atlassian.com/ex/confluence/<cloudId>.
   Rotas: https://developer.atlassian.com/cloud/confluence/rest/v2/ */
const N = require('./nucleo.js'), R = N.P.raiz, fs = require('fs'), path = require('path');
// Mensagem pronta para a pessoa ler. Qualquer outro erro é defeito nosso e não vai para a tela.
class Aviso extends Error { constructor(m, extra) { super(m); this.aviso = true; Object.assign(this, extra); } }

/* dados/arvore.json guarda, por site, os IDs das pastas e páginas de produto. VAI para o git: é o que impede duplicar a árvore quando alguém renomeia. */
const mapa = x => !!x && typeof x === 'object' && !Array.isArray(x);
function guarda(arq, site, base) {
  const tudo = () => { let t; try { t = fs.readFileSync(arq, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return {}; throw new Aviso(`Não consegui ler ${path.basename(arq)}. Confira se o arquivo está liberado.`); } let j; try { j = JSON.parse(t.replace(/^\ufeff/, '')); } catch { /* cai na conferência */ } if (!mapa(j) || Object.values(j).some(x => !mapa(x) || Object.keys(base).some(k => k in x && !mapa(x[k])))) throw new Aviso(`O arquivo ${path.basename(arq)} está ilegível. Recupere a versão do repositório antes de continuar.`); return j; };
  const ler = () => Object.assign({}, base, tudo()[site]);
  // Relê antes de gravar e troca o arquivo de uma vez: gravação simultânea ou interrompida não perde nem corrompe.
  const mudar = f => { const t = tudo(), s = Object.assign({}, base, t[site]); f(s); t[site] = s; const tmp = `${arq}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(t, null, 2) + '\n'); fs.renameSync(tmp, arq); };
  return { ler, mudar };
}
const vazio = () => ({ pastas: {}, produtos: {} });

function cliente(env = process.env) {
  const site = (env.CONFLUENCE_SITE || R.site).replace(/\/$/, ''), email = String(env.CONFLUENCE_EMAIL || '').trim(), token = String(env.CONFLUENCE_TOKEN || '').trim();
  if (!email || !token) return null;
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Aviso('O token tem espaço ou caractere estranho. Copie de novo.');
  const basico = 'Basic ' + Buffer.from(email + ':' + token).toString('base64'), dir = env.CONFLUENCE_DADOS || path.join(__dirname, 'dados');
  const arvore = guarda(path.join(dir, 'arvore.json'), site, vazio());
  const pede = async (u, o = {}) => {
    try { const r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(30000), ...o }); return { ok: r.ok, status: r.status, espera: r.headers.get('retry-after'), texto: await r.text() }; }
    catch (e) { const cod = String(e.cause && e.cause.code || ''); throw new Aviso(/CERT|ISSUER|SELF_SIGNED/.test(cod) ? 'O certificado da rede da empresa não foi aceito. Abra pelo CONECTAR.cmd, com o Node 22.19 ou mais novo.' : e.name === 'TimeoutError' ? 'O Confluence demorou demais para responder.' : 'Sem conexão com o Confluence. Confira a rede ou a VPN.', { semResposta: true }); }
  };
  const json = t => { try { const j = JSON.parse(t); return j && typeof j === 'object' ? j : {}; } catch { return {}; } };
  // Descobre uma vez, só com leitura, qual endereço e qual forma de login este token aceita.
  let via = null;
  const descobrir = async () => {
    // Só 200 vale: 404 também aparece quando o endereço não é o deste token. Fora do ar ou limite não é login recusado.
    const tenta = async (base, aut) => { const r = await pede(`${base}/wiki/api/v2/spaces?keys=${R.espaco}`, { headers: { Authorization: aut, Accept: 'application/json' } }); if (r.status === 429 || r.status >= 500) throw new Aviso(r.status === 429 ? 'O Confluence pediu para esperar. Tente de novo em um minuto.' : `O Confluence está fora do ar (erro ${r.status}). Tente de novo depois.`); return r.ok; };
    if (await tenta(site, basico)) return { base: site, aut: basico };
    const id = json((await pede(site + '/_edge/tenant_info')).texto).cloudId;
    if (id) { const base = (env.CONFLUENCE_GATEWAY || 'https://api.atlassian.com') + '/ex/confluence/' + encodeURIComponent(id); for (const aut of [basico, 'Bearer ' + token]) if (await tenta(base, aut)) return { base, aut }; }
    throw new Aviso('Login recusado: confira o e-mail e o token.', { status: 401 });
  };
  async function api(metodo, rota, corpo) {
    if (!via) via = descobrir().catch(e => { via = null; throw e; });
    const { base, aut } = await via;
    const r = await pede(base + '/wiki' + rota, { method: metodo, headers: { Authorization: aut, Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo && JSON.stringify(corpo) });
    if (!r.ok) throw new Aviso({ 400: 'O Confluence recusou o pedido. O título pode já existir no espaço, até em página arquivada.', 401: 'Login recusado: confira o e-mail e o token.', 403: 'Sua conta não tem permissão para isso neste espaço.', 404: 'Não encontrado, ou sua conta não tem permissão.', 413: 'A página ficou grande demais para o Confluence.', 429: `O Confluence pediu para esperar${r.espera ? ' ' + r.espera + ' segundos' : ' um pouco'}. Tente de novo depois.` }[r.status] || `O Confluence respondeu com erro ${r.status}.`, { status: r.status, semResposta: r.status >= 500 });
    return json(r.texto);
  }
  const lista = async rota => { const out = []; let u = rota; for (let i = 0; u && i < 50; i++) { const j = await api('GET', u); out.push(...(j.results || [])); const n = j._links && j._links.next; u = n ? n.replace(/^.*?\/wiki(?=\/)/, '') : null; } return out; };
  const espacoId = async () => { const e = (await lista('/api/v2/spaces?keys=' + R.espaco))[0]; if (!e) throw new Aviso(`Sua conta não enxerga o espaço ${R.espaco}. Peça acesso a quem administra o espaço.`); return e.id; };
  // Título é único no espaço, e página arquivada continua ocupando o dela.
  const achar = async (espaco, titulo) => (await lista(`/api/v2/pages?space-id=${espaco}&title=${encodeURIComponent(titulo)}&status=current&status=archived`)).find(p => p.title === titulo) || null;
  const filhos = pasta => lista(`/api/v2/folders/${pasta}/direct-children?limit=100`);
  const pega = async (rota, vale) => { try { const p = await api('GET', rota); return vale.includes(p.status) ? p : null; } catch (e) { if (e.status === 404) return null; throw e; } };
  // Quem entrou. Token com escopos sem read:confluence-user não diz o nome: aí vale o e-mail.
  let quem = null;
  const eu = () => quem || (quem = (async () => { try { const u = await api('GET', '/rest/api/user/current'); if (u.type === 'anonymous') throw new Aviso('Login recusado: confira o e-mail e o token.', { status: 401 }); return { id: u.accountId || null, nome: u.displayName || u.publicName || email }; } catch (e) { if (e.status === 403) return { id: null, nome: email }; throw e; } })().catch(e => { quem = null; throw e; }));

  /* Situação da árvore, só leitura. Primeiro pelo ID guardado (sobrevive a renomear e mover), depois pelo nome. */
  const situacao = async espaco => {
    const s = arvore.ler(), itens = []; let tem = await filhos(R.pastaId);
    // A árvore inteira mora numa subpasta que uma pessoa cria à mão: nada do que já existe na pasta do time é tocado.
    if (R.subpasta) { const f = (s.pastas._raiz && await pega('/api/v2/folders/' + encodeURIComponent(s.pastas._raiz), ['current'])) || tem.find(x => x.type === 'folder' && x.title === R.subpasta) || null; itens.push({ tipo: 'pasta', chave: '_raiz', nome: R.subpasta, achado: f }); tem = f ? await filhos(f.id) : []; }
    for (const a of N.P.areas) {
      const nome = 'Dados: ' + a.nome, f = (s.pastas[a.id] && await pega('/api/v2/folders/' + encodeURIComponent(s.pastas[a.id]), ['current'])) || tem.find(x => x.type === 'folder' && x.title === nome) || null;
      itens.push({ tipo: 'pasta', chave: a.id, nome, achado: f });
      for (const p of N.P.produtos.filter(x => x.area === a.id)) { const x = await paginaDoProduto(espaco, p, s); itens.push({ tipo: 'produto', chave: p.id, area: a.id, nome: N.nomePagina(p), achado: x }); }
    }
    return itens;
  };
  const paginaDoProduto = async (espaco, p, s = arvore.ler()) => (s.produtos[p.id] && await pega('/api/v2/pages/' + encodeURIComponent(s.produtos[p.id]), ['current', 'archived'])) || await achar(espaco, N.nomePagina(p));
  // true, false ou null, quando a Atlassian não informa a permissão.
  const permissao = async esp => { const id = esp || await espacoId(); try { const l = (await api('GET', `/api/v2/spaces/${id}/operations`)).operations || []; return l.length ? l.some(o => o.operation === 'create' && o.targetType === 'page') : null; } catch (e) { if (e.semResposta || e.status === 401) throw e; return null; } };
  // Confere acesso sem criar nada.
  const conferir = async () => {
    const esp = await espacoId(), pasta = await api('GET', '/api/v2/folders/' + R.pastaId);
    if (pasta.spaceId && String(pasta.spaceId) !== String(esp)) throw new Aviso(`A pasta ${R.pastaId} não é do espaço ${R.espaco}.`);
    const pode = await permissao(esp);
    return { espaco: esp, pasta: pasta.title, pode, filhos: (await filhos(R.pastaId)).map(x => x.title), itens: await situacao(esp) };
  };
  const link = p => site + '/wiki' + ((p._links && (p._links.webui || p._links.editui)) || '/pages/viewpage.action?pageId=' + p.id);
  // Anexa um arquivo à página. A Atlassian exige o cabeçalho X-Atlassian-Token contra pedido forjado.
  const anexar = async (pagina, nome, tipo, dados) => {
    const { base, aut } = await via, corpo = new FormData(); corpo.append('file', new Blob([dados], { type: tipo }), nome); corpo.append('minorEdit', 'true');
    const r = await pede(`${base}/wiki/rest/api/content/${pagina}/child/attachment`, { method: 'POST', headers: { Authorization: aut, Accept: 'application/json', 'X-Atlassian-Token': 'nocheck' }, body: corpo });
    if (!r.ok) throw new Aviso('O Confluence não aceitou o anexo.', { status: r.status });
  };
  // O que esta pessoa já publicou pela ferramenta, de qualquer computador. A etiqueta doc-dados marca as nossas.
  const minhas = async () => (await api('GET', `/rest/api/content/search?limit=50&expand=history&cql=${encodeURIComponent(`type = page and space = "${R.espaco}" and label = "doc-dados" and creator = currentUser() order by created desc`)}`)).results?.map(p => ({ id: String(p.id), titulo: String(p.title || ''), link: link(p), em: Date.parse(p.history && p.history.createdDate) || 0 })) || [];
  return { api, minhas, anexar, espacoId, achar, eu, email, paginaDoProduto, situacao, permissao, conferir, arvore, link, site };
}

/* Publica a página no nome de quem entrou, depois que a pessoa revisou e aprovou na tela. Nunca sobrescreve página existente.
   Resposta perdida: o título publicado é único no espaço, então dá para conferir se a página nasceu, e tentar de novo não duplica. */
const emCurso = new Set();
async function publicar(doc, c, png) {
  if (!c) throw new Aviso('Entre com a sua conta Atlassian para publicar.', { status: 401 });
  let g = N.gerar(doc); if (g.erros.length) throw new Aviso('Faltam campos: ' + g.erros[0].msg, { erros: g.erros });
  const chave = c.site + '|' + g.titulo; if (emCurso.has(chave)) throw new Aviso('Esta documentação já está sendo publicada. Aguarde.');
  emCurso.add(chave);
  try {
    const eu = await c.eu(); g = N.gerar(doc, eu.nome);   // o responsável é quem publica
    const esp = await c.espacoId(), p = N.produto(doc.produto), pai = await c.paginaDoProduto(esp, p);
    if (!pai) throw new Aviso(`A página "${N.nomePagina(p)}" ainda não existe no Confluence. Alguém precisa criar a árvore uma vez, com o CONECTAR.cmd.`);
    if (pai.status === 'archived') throw new Aviso(`A página "${pai.title}" está arquivada. Restaure no Confluence antes de publicar.`, { link: c.link(pai) });
    // Sem o escopo read:confluence-user não dá para saber quem é a pessoa: eu.id vem vazio.
    const minha = x => !!eu.id && x.authorId === eu.id && String(x.parentId) === String(pai.id);
    const ja = await c.achar(esp, g.titulo);
    if (ja) throw new Aviso(minha(ja) ? 'Você já publicou uma página com esse título. O texto de agora não foi enviado.' : eu.id ? 'Já existe uma página com esse título. Nada foi alterado.' : 'Já existe uma página com esse título. Pode ser a sua: confira antes de publicar com outro nome.', { link: c.link(ja), minha: minha(ja) });
    let pg;
    try { pg = await c.api('POST', '/api/v2/pages', { spaceId: esp, status: 'current', title: g.titulo, parentId: pai.id, body: { representation: 'storage', value: g.fluxograma && !png ? g.semImagem : g.storage } }); if (!pg.id) throw new Aviso('O Confluence respondeu sem confirmar a página.', { semResposta: true }); }
    catch (e) {
      if (!e.semResposta) throw e;
      try { pg = await c.achar(esp, g.titulo); } catch { /* continua sem saber */ }
      // Não existia segundos antes, está no lugar certo: sem saber quem é a pessoa, isso basta.
      if (!pg || !(minha(pg) || (!eu.id && String(pg.parentId) === String(pai.id)))) throw new Aviso(e.message + ' Não deu para confirmar a publicação. Pode tentar de novo: se a página já tiver nascido, a ferramenta avisa e não duplica.');
    }
    const faltou = [];
    if (g.fluxograma && !png) faltou.push('a imagem do fluxograma');
    else if (g.fluxograma) {
      try { await c.anexar(pg.id, g.fluxograma.imagem, 'image/png', png); } catch { faltou.push(`a imagem do fluxograma (anexe "${g.fluxograma.imagem}" na página)`); }
      try { await c.anexar(pg.id, g.fluxograma.editavel, 'application/xml', g.fluxograma.drawio); } catch { faltou.push('o arquivo do draw.io'); }
    }
    try { await c.api('POST', `/rest/api/content/${pg.id}/label`, g.etiquetas.map(name => ({ prefix: 'global', name }))); } catch { faltou.push('as etiquetas'); }
    return { id: pg.id, titulo: g.titulo, link: c.link(pg), por: eu.nome, aviso: faltou.length ? `A página foi publicada, mas sem ${faltou.join(' e ')}.` : null };
  } finally { emCurso.delete(chave); }
}
module.exports = { cliente, publicar, Aviso };
