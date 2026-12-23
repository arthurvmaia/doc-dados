/* NÚCLEO: valida a entrada, resolve caminho e título e gera a doc. Roda igual no navegador e no Node. */
(function (raiz, f) {
  if (typeof module === 'object') module.exports = f(require('./dados/templates.js'), require('./dados/produtos.js'), require('./fluxograma.js'));
  else raiz.NUCLEO = f(raiz.TEMPLATES, raiz.PRODUTOS, raiz.FLUXOGRAMA);
})(this, function (T, P, F) {
  const semControle = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
  const esc = s => semControle(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const linhas = s => String(s || '').split(/\r?\n/).map(x => x.trim().replace(/^[-*•]\s+|^\d+[.)]\s+/, '')).filter(Boolean);
  const produto = id => P.produtos.find(x => x.id === id);
  const cheia = (l, c) => c.colunas.some(k => k.opcoes && k.status ? false : String(l[k.id] || '').trim());
  const linhasTabela = (c, v) => (Array.isArray(v) ? v : []).filter(l => l && typeof l === 'object' && cheia(l, c));
  const vazio = (c, v) => c.tipo === 'tabela' ? !linhasTabela(c, v).length : !String(v == null ? '' : v).trim();
  const ativo = (c, v) => !c.mostraSe || v[c.mostraSe.campo] === c.mostraSe.valor;
  const dataBR = d => String(d).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
  const urlBoa = u => /^https?:\/\/[^\s"<>]+$/i.test(String(u).trim());

  function tiposDo(produtoId) { const p = produto(produtoId); return p ? p.tipos.map(t => ({ id: t, nome: T.tipos[t].nome, quando: T.tipos[t].quando })) : []; }
  function campos(tipo) { return T.cabecalho.concat(...T.tipos[tipo].secoes.map(s => s.campos)); }
  const nomePagina = p => 'Dados | ' + p.nome;           // título é único no espaço inteiro: o prefixo evita bater com página de outro time
  function titulo(d) {
    const p = produto(d.produto), v = d.valores || {};
    return [T.tipos[d.tipo].nome, p.nome, (String(v.assunto || '').trim() + (historia(v.historia) ? ' (' + historia(v.historia).codigo + ')' : '')).trim()].filter(Boolean).join(' | ');
  }
  function caminho(d) {
    const p = produto(d.produto), a = P.areas.find(x => x.id === p.area);
    return [P.raiz.nome, ...(P.raiz.subpasta ? [P.raiz.subpasta] : []), 'Dados: ' + a.nome, nomePagina(p), titulo(d)];
  }
  const etiquetas = d => ['doc-dados', 'produto-' + d.produto, 'tipo-' + d.tipo];

  const MODELO = /\[(?:(?:inserir|preencher)\b|(?:id|nome|data|link) d[aeo]s?\b|0[.,]0|r\$ ?0)[^\]]*\]|\bxxx+\b|lorem ipsum/i;
  /* Barra o valor escrito, não a variável. Dúvida resolvida assim: formato inconfundível barra sempre; valor depois de uma
     palavra como "senha" ou "token" barra se parece segredo, e não nome de coluna, variável, tipo ou marcador. */
  const SEGREDOS = [
    /-----BEGIN [A-Z ]*PRIVATE KEY|AccountKey=(?![{$<%])|\bAKIA[0-9A-Z]{16}\b|\bATATT[\w-]{10,}|\bdapi[0-9a-f]{20,}|\bgh[pousr]_\w{20,}|\bgithub_pat_\w{20,}|\bxox[abprs]-[\w-]{10,}|\bAIza[\w-]{30,}|\beyJ[\w-]{8,}\.eyJ[\w-]{8,}|[A-Za-z0-9+\/]{86}==/,
    /(?:account\.key|client\.secret|fs\.azure\.sas)[\w.${}-]*["']?\s*[,=:]\s*f?["'](?![{$<%*])[^"'\n]{16,}["']/i,
    /(?:account\.key|client\.secret|fs\.azure\.sas)[\w.-]*(?:\s*[=:]\s*|[ \t]+)(?![{$<%*"']|dbutils)(?=[^\s"']*\d)[^\s"']{16,}/i,
    /;\s*(?:password|pwd)\s*=\s*(?![{$<%*"'])(?=[^;\s"']*\d)[^;\s"']{6,}/i,
    /[?&]sig=(?![{$<%*])[A-Za-z0-9%+\/=_-]{20,}/i,
    /SecureString["']\s*,\s*["']value["']\s*:\s*["'](?![{$<%*@])[^"'\n]{4,}["']/i, /--(?:conn-)?password[ =]+["']?(?![{$<%*"'])(?=[^\s"']*\d)[^\s"']{6,}/i,
    /\bBearer\s+(?![{$<%*])(?=[\w.~+\/-]*\d)[\w.~+\/-]{16,}/i,
    /\b[a-z][a-z0-9+.-]{0,30}:\/\/[^\s:\/@"'{}$<]{1,200}:(?![{$<%*])[^\s@\/"']{1,200}@/i];
  const CHAVE = '(senha|password|passwd|pwd|secret|token|api[_-]?key|(?:secret[_-]?)?access[_-]?key)\\d?["\']?\\s{0,20}';
  const ENTRE_ASPAS = new RegExp(CHAVE + '(:=|=>|==|[:=,]|\\s|\\bby\\s)\\s{0,20}[bfr]?(["\'])([^"\'\\n]{6,300})\\3', 'gi'), IDENTIFICADO = /\bidentified\s+by\s+["']?(?![{$<%*&:])([^\s"';]{6,})/i;
  const SOLTO = new RegExp(CHAVE + '(:=|[:=])\\s{0,20}([^\\s"\',;)}\\]]{6,300})', 'gi');
  const marcador = v => /^[{$<%*&:\[]|^@(?:\{|[a-z]+\()|\{\{|\$\{|^(.)\1+$/.test(v), nome = v => /^[A-Za-z_][A-Za-z_]*([ _.\-\/][A-Za-z_]+)+$/.test(v) || /^(string|varchar|text|integer|boolean|optional|required|obrigat[oó]ri[oa]|username|usuario|password|secret)$/i.test(v);
  function temSegredo(x) {
    if (SEGREDOS.some(r => r.test(x)) || IDENTIFICADO.test(x)) return true;
    for (const m of x.matchAll(ENTRE_ASPAS)) { const forte = /^(senha|passw|pwd)/i.test(m[1]) && /[:=]/.test(m[2]); if (!marcador(m[4]) && !nome(m[4]) && (forte || /\d/.test(m[4]))) return true; }
    // Sem aspas quase sempre é variável: só barra com número e sem cara de código (ponto, colchete, parêntese ou nome_com_partes).
    for (const m of x.matchAll(SOLTO)) if (!marcador(m[3]) && /\d/.test(m[3]) && !/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*[(\[]|^[a-z_]\w*(?:\.[A-Za-z_]\w*)+$|^projects\/|^[a-z]+\d?(_[a-z0-9]+)+$|^https?:/i.test(m[3])) return true;
    return false;
  }
  const CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;

  // Aceita o link da história (tela da história ou quadro) e também só o código, que vira link.
  function historia(x) { const t = String(x || '').trim(), m = t.match(/(?:^|\/browse\/|\/issues\/|[?&]selectedIssue=)([A-Z][A-Z0-9]+-\d+)(?=$|[\/?#&])/i); if (!m || (/^https?:/i.test(t) ? !urlBoa(t) : t.length !== m[1].length)) return null; const codigo = m[1].toUpperCase(); let base = P.raiz.site;
    if (/^https?:/i.test(t)) try { const u = new URL(t); if (!u.hostname.includes('.')) return null; base = u.origin; } catch { return null; }   // endereço quebrado não pode derrubar a tela
    return { codigo, link: `${base}/browse/${codigo}` }; }

  function validar(d) {
    const erros = [], p = produto(d && d.produto);
    if (!p) return [{ campo: 'produto', msg: 'Escolha o produto.' }];
    if (!p.tipos.includes(d.tipo)) return [{ campo: 'tipo', msg: 'Escolha o tipo de documentação.' }];
    const v = d.valores || {};
    for (const c of campos(d.tipo)) {
      if (!ativo(c, v)) continue;
      const x = v[c.id], e = msg => erros.push({ campo: c.id, msg: c.rotulo + ': ' + msg });
      if (vazio(c, x)) { if (c.obrigatorio) e('falta preencher.'); continue; }
      const txt = c.tipo === 'tabela' ? linhasTabela(c, x).map(l => c.colunas.map(k => l[k.id] || '').join(' ')).join('\n') : String(x);
      if (c.jira) { if (!historia(txt)) e('cole o link da história, por exemplo ' + P.raiz.site + '/browse/NPF-1234'); continue; }
      if (c.padraoRegex && !new RegExp(c.padraoRegex).test(txt.trim())) e('formato esperado, por exemplo NPF-1234.');
      if (c.tipo === 'link' && !urlBoa(txt)) e('precisa ser um endereço completo, com https://');
      if (c.tipo === 'escolha' && !c.opcoes.includes(x)) e('opção inválida.');
      if (c.tipo === 'data' && (!/^\d{4}-\d{2}-\d{2}$/.test(txt) || isNaN(Date.parse(txt)))) e('data inválida.');
      if (c.tipo !== 'bloco' && MODELO.test(txt)) e('ainda tem texto de modelo para trocar ("' + txt.match(MODELO)[0] + '").');
      if (temSegredo(txt)) e('parece ter senha, chave ou token. Tire antes de publicar.');
      if (CPF.test(txt)) e('parece ter um CPF. Troque por um exemplo fictício descrito em texto.');
    }
    if (titulo(d).length > 250) erros.push({ campo: 'assunto', msg: 'Assunto: o título ficou longo demais.' });
    return erros;
  }

  /* Fluxograma: [origens, processamento, destinos] por linha, montado com o que a pessoa já preencheu. */
  function diagrama(c, v) {
    const pipe = ativo({ mostraSe: { campo: 'tem_carga', valor: 'Sim' } }, v) || v.tem_carga == null ? [[v.pipeline, true], [v.orquestrador]] : [['View, sem carga']], ls = x => String(x || '').split(/[\n,;]+/).map(y => [y.trim().replace(/^`|`$/g, ''), true]), limpo = l => l.filter(y => String(y[0] || '').trim());
    if (c.id === 'fluxo') return linhasTabela(c, v.fluxo).map(l => [limpo(ls(l.origem)), limpo([...pipe, [l.modo]]), limpo([[l.destino, true], [l.camada]])]);
    const alvo = Array.isArray(v.objetos) ? v.objetos.filter(Boolean).map(o => [o.objeto, true]) : [[v.destino], [v.canal], [v.arquivo, true]];
    return [[limpo(linhas(v.fontes).map(y => [y.replace(/^`|`$/g, ''), true])), limpo(pipe), limpo(alvo)]];
  }

  function desenho(c, v) {
    if (c.id === 'fluxo') return F.montar(v, linhasTabela(c, v.fluxo).map(l => ({ origens: String(l.origem || '').split(/[\n;]+|,(?![^(]*\))/), destinos: [l.destino], camada: l.camada, modo: l.modo })));
    const [de, pipe, pa] = diagrama(c, v)[0]; return F.montar(v, [{ origens: de.map(x => x[0]), destinos: pa.map(x => x[0]), passo: (pipe[0] || [])[0], sub: (pipe[1] || [])[0] }]);
  }

  /* Doc intermediária: a mesma lista de blocos alimenta os três formatos, então eles nunca divergem.
     Ordem da página: resumo, ficha e seções numeradas. */
  function montar(d, quem) {
    const v = d.valores || {}, b = [], p = produto(d.produto), secoes = T.tipos[d.tipo].secoes, ids = new Map(), topo = [], cab = [['Produto', p.nome], ['Domínio', P.areas.find(x => x.id === p.area).nome], ['Tipo de entrega', T.tipos[d.tipo].nome]];
    for (const s of secoes) for (const c of s.campos) if (ativo(c, v) && !vazio(c, v[c.id])) ids.set(c.id, c);
    const tem = id => ids.has(id) ? v[id] : null;
    for (const c of T.cabecalho) if (c.id !== 'assunto' && !vazio(c, v[c.id])) cab.push(c.jira && historia(v[c.id]) ? [c.rotulo, historia(v[c.id]).link, historia(v[c.id]).codigo] : [c.rotulo, c.tipo === 'data' ? dataBR(v[c.id]) : String(v[c.id]).trim()]);
    if (quem) cab.push(['Responsável', String(quem).trim()]);
    if (tem('agendamento')) cab.push(['Frequência', String(v.agendamento).trim()]);
    if (tem('fluxo')) { const m = [...new Set(linhasTabela(ids.get('fluxo'), v.fluxo).map(l => l.modo).filter(Boolean))]; if (m.length) cab.push(['Tipo de carga', m.join(', ')]); }
    for (const c of ids.values()) { if (c.ficha) cab.push([c.rotulo.replace(/\?$/, ''), String(v[c.id]).trim()]); if (c.resumo) topo.push(...linhasPar(v[c.id])); }
    if (topo.length) b.push({ t: 'painel', x: 'Resumo', itens: topo });
    b.push({ t: 'ficha', cab: ['Item', 'Valor'], linhas: cab });
    let n = 0; const h = x => b.push({ t: 'h', x: `${++n}. ${x}` });
    for (const s of secoes) {
      const ok = s.campos.filter(c => ids.has(c.id) && !c.resumo && !c.ficha), soltos = s.campos.filter(c => !c.secao && !c.resumo && !c.ficha).length === 1;
      if (s.ativos) {
        const ls = [], vi = new Set(), por = (k, x) => { x = String(x || '').trim(); if (x && !vi.has(x)) { vi.add(x); ls.push([String(k || '').trim(), x]); } };
        if (tem('pipeline')) por('DAG, pipeline ou job', v.pipeline); if (tem('link_execucao')) por(ids.get('link_execucao').rotulo, v.link_execucao);
        if (tem('fluxo')) linhasTabela(ids.get('fluxo'), v.fluxo).forEach(l => por(l.camada === 'Raw' ? 'Arquivos de entrada' : 'Tabela de destino', l.destino)); if (tem('objetos')) linhasTabela(ids.get('objetos'), v.objetos).forEach(l => por(l.tipo || 'Tabela ou view', l.objeto));
        if (tem('link_codigo')) por('Repositório ou pasta do código', v.link_codigo); if (tem('ativos')) linhasTabela(ids.get('ativos'), v.ativos).forEach(l => por(l.ativo, l.local || '-'));
        if (ls.length) { h(s.titulo); b.push({ t: 'props', cab: ['Ativo', 'Localização'], linhas: ls.map(l => [l[0], l[1], l[1] !== '-']) }); }
        continue;
      }
      if (s.detalhe) {
        // Uma seção por tecnologia, um item por componente, na ordem de "Tecnologias e componentes".
        const limpo = x => String(x || '').trim(), nome = l => limpo(l.componente) || 'Geral', tec = tem('tecnologias') ? linhasTabela(ids.get('tecnologias'), v.tecnologias) : [], grupos = new Map(), todos = new Set(ok.flatMap(c => linhasTabela(c, v[c.id]).map(nome)));
        for (const x of new Set([...tec.map(l => limpo(l.componente)).filter(x => todos.has(x)), ...todos])) { const g = limpo((tec.find(l => limpo(l.componente) === x) || {}).tecnologia) || 'Outros componentes'; grupos.set(g, [...(grupos.get(g) || []), x]); }
        for (const [g, cs] of grupos) { h(g); cs.forEach((x, k) => { b.push({ t: 'sub', x: `${n}.${k + 1} ${x}` });
          for (const c of ok) { const ls = linhasTabela(c, v[c.id]).filter(l => nome(l) === x), cols = c.colunas.slice(1).filter(q => ls.some(l => limpo(l[q.id]))); if (!cols.length) continue;
            if (c.id === 'det_codigo') { for (const l of ls) { b.push({ t: 'rot', x: limpo(l.titulo) || 'Código' }); if (limpo(l.codigo)) b.push({ t: 'cod', x: dobra(String(l.codigo).replace(/\s+$/, '')) }); } continue; }
            b.push({ t: 'rot', x: c.rotulo }); b.push(c.id === 'det_regras' ? { t: 'ul', itens: ls.map(l => limpo(l.regra)).filter(Boolean) } : { t: 'tab', cols, linhas: ls }); } }); }
        continue;
      }
      let props = [], aberta = false;
      const fecha = () => { if (props.length === 1) b.push({ t: 'kv', k: props[0][0], x: props[0][1], codigo: props[0][2] }); else if (props.length) b.push({ t: 'props', cab: ['Propriedade', 'Valor'], linhas: props }); props = []; };
      for (const c of ok) {
        const x = v[c.id], unico = soltos || !!c.secao;
        if (c.secao) { fecha(); h(c.secao); } else if (!aberta) { h(s.titulo); aberta = true; }
        if (['texto', 'escolha', 'codigo', 'link', 'local', 'data'].includes(c.tipo)) { props.push([c.rotulo, c.tipo === 'data' ? dataBR(x) : String(x).trim(), c.tipo === 'codigo' || c.tipo === 'local']); continue; }
        fecha();
        if (c.diagrama) { const f = desenho(c, v); if (f) b.push({ t: 'img', f }); b.push({ t: 'fluxo', linhas: diagrama(c, v) }); continue; }
        if (!unico) b.push({ t: 'sub', x: c.rotulo });
        if (c.porTabela) { const ls = linhasTabela(c, x), de = l => String(l.tabela || '').trim(); for (const t of new Set(ls.map(de))) { const q = ls.filter(l => de(l) === t); if (t) b.push({ t: 'sub', x: t }); b.push({ t: 'tab', cols: c.colunas.filter(k => k.id !== 'tabela' && q.some(l => String(l[k.id] || '').trim())), linhas: q }); } continue; }
        if (c.tipo === 'tabela') b.push({ t: 'tab', cols: c.colunas.filter(k => linhasTabela(c, x).some(l => String(l[k.id] || '').trim())), linhas: linhasTabela(c, x) });
        else if (c.tipo === 'lista' || c.tipo === 'passos') b.push({ t: c.tipo === 'lista' ? 'ul' : 'ol', itens: linhas(x) });
        else if (c.tipo === 'bloco') b.push({ t: 'cod', x: String(x).replace(/\s+$/, '') });
        else linhasPar(x).forEach(y => b.push({ t: 'p', x: y }));
      }
      fecha();
    }
    return b;
  }
  const linhasPar = s => String(s).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const lk = (s, codigo) => urlBoa(s) ? `<a href="${esc(s)}">${esc(s)}</a>` : codigo ? `<code>${esc(s)}</code>` : esc(s);
  const COR = { Sucesso: 'Green', Alerta: 'Yellow', Falha: 'Red', Conforme: 'Green', Desvio: 'Yellow' };

  const IMAGEM = 'fluxograma.png', EDITAVEL = 'fluxograma.drawio';
  // Nada na página rola de lado: a imagem cabe na coluna de texto do Confluence e linha longa de SQL continua na de baixo.
  const COLUNA = 760, LINHA = 78, SQL = /^\s*(?:WITH|SELECT|MERGE|INSERT|CREATE|UPDATE|DELETE)\b/i;
  function dobra(t) {
    if (!SQL.test(t)) return t;
    return t.split('\n').map(l => {
      if (l.length <= LINHA || /--|\/\*|\*\//.test(l)) return l;
      const rec = l.match(/^\s*/)[0].slice(0, 30) + '  ', r = []; let ini = 0, corte = -1, asp = '';
      for (let i = 0; i < l.length; i++) { const c = l[i]; if (asp) { if (c === asp) asp = ''; } else if (c === "'" || c === '"' || c === '`') asp = c; else if (c === ' ' && l.slice(ini, i).trim()) { if (i - ini + (r.length ? rec.length : 0) > LINHA && corte > ini) { r.push(l.slice(ini, corte)); ini = corte + 1; } corte = i; } }
      if (l.length - ini + (r.length ? rec.length : 0) > LINHA && corte > ini && !asp) { r.push(l.slice(ini, corte)); ini = corte + 1; }
      return [...r, l.slice(ini)].map((x, i) => i ? rec + x : x).join('\n');
    }).join('\n');
  }
  function html(b, storage) {
    const cel = (k, x) => { x = String(x || '').trim(); if (!x) return '';
      if (k.status && storage && COR[x]) return `<ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${COR[x]}</ac:parameter><ac:parameter ac:name="title">${esc(x)}</ac:parameter></ac:structured-macro>`;
      return k.codigo ? `<code>${esc(x)}</code>` : inl(x); };
    const dupla = (cab, ls) => '<table><tbody><tr>' + cab.map(x => `<th><p>${esc(x)}</p></th>`).join('') + '</tr>' + ls.map(l => `<tr><td><p>${esc(l[0])}</p></td><td><p>${l[1]}</p></td></tr>`).join('') + '</tbody></table>';
    return b.map(n => {
      switch (n.t) {
        case 'img': return storage ? `<ac:image ac:align="center" ac:layout="center" ac:width="${Math.min(COLUNA, n.f.w)}" ac:alt="Fluxograma da demanda"><ri:attachment ri:filename="${IMAGEM}" /></ac:image><p>Para editar o desenho, abra no draw.io: <ac:link><ri:attachment ri:filename="${EDITAVEL}" /><ac:plain-text-link-body><![CDATA[${EDITAVEL}]]></ac:plain-text-link-body></ac:link></p>` : `<div class="desenho">${F.svg(n.f)}</div>`;
        case 'painel': { const c = `<h2>${esc(n.x)}</h2>` + n.itens.map(x => `<p>${inl(x)}</p>`).join(''); return storage ? `<ac:structured-macro ac:name="info"><ac:parameter ac:name="icon">false</ac:parameter><ac:rich-text-body>${c}</ac:rich-text-body></ac:structured-macro>` : `<div class="painel">${c}</div>`; }
        case 'ficha': return dupla(n.cab, n.linhas.map(l => [l[0], l[2] ? `<a href="${esc(l[1])}">${esc(l[2])}</a>` : urlBoa(l[1]) ? lk(l[1]) : inl(l[1])]));
        case 'props': return dupla(n.cab, n.linhas.map(l => [l[0], urlBoa(l[1]) || l[2] ? lk(l[1], l[2]) : inl(l[1])]));
        case 'fluxo': { const cx = (l, cor) => `<td${storage ? ` data-highlight-colour="${cor}"` : ` style="background:${cor}"`}>` + (l.length ? l : [['A definir']]).map(y => `<p>${y[1] ? `<code>${esc(y[0])}</code>` : esc(y[0])}</p>`).join('') + '</td>', seta = '<td><p>→</p></td>';
          return `<table${storage ? '' : ' class="fluxo"'}><tbody><tr>` + ['Origem', '', 'Processamento', '', 'Destino'].map(x => `<th><p>${x}</p></th>`).join('') + '</tr>' + n.linhas.map(l => '<tr>' + cx(l[0], '#deebff') + seta + cx(l[1], '#eae6ff') + seta + cx(l[2], '#fffae6') + '</tr>').join('') + '</tbody></table>'; }
        case 'h': return `<h2>${esc(n.x)}</h2>`;
        case 'sub': return `<h3>${esc(n.x)}</h3>`;
        case 'rot': return `<p><strong>${esc(n.x)}</strong></p>`;
        case 'p': return `<p>${inl(n.x)}</p>`;
        case 'kv': return `<p><strong>${esc(n.k)}:</strong> ${urlBoa(n.x) ? lk(n.x) : n.codigo ? '<code>' + esc(n.x) + '</code>' : inl(n.x)}</p>`;
        case 'ul': case 'ol': return `<${n.t}>` + n.itens.map(i => `<li><p>${inl(i)}</p></li>`).join('') + `</${n.t}>`;
        case 'tab': return '<table><tbody><tr>' + n.cols.map(k => `<th><p>${esc(k.rotulo)}</p></th>`).join('') + '</tr>' + n.linhas.map(l => '<tr>' + n.cols.map(k => `<td><p>${cel(k, l[k.id])}</p></td>`).join('') + '</tr>').join('') + '</tbody></table>';
        case 'cod': return storage ? `<ac:structured-macro ac:name="code"><ac:plain-text-body><![CDATA[${semControle(n.x).replace(/]]>/g, ']]]]><![CDATA[>')}]]></ac:plain-text-body></ac:structured-macro>` : `<pre><code>${esc(n.x)}</code></pre>`;
      }
    }).join('\n');
  }
  function markdown(b) {
    const c = s => String(s || '').trim().replace(/\r?\n/g, ' ').replace(/\|/g, '\\|');
    const tab = (h, ls) => ['| ' + h.join(' | ') + ' |', '|' + h.map(() => '---').join('|') + '|', ...ls.map(l => '| ' + l.join(' | ') + ' |')].join('\n');
    return b.map(n => ({
      img: () => '```mermaid\n' + F.mermaid(n.f) + '\n```',
      painel: () => '## ' + n.x + '\n\n' + n.itens.join('\n\n'), ficha: () => tab(n.cab, n.linhas.map(l => [c(l[0]), l[2] ? `[${l[2]}](${l[1]})` : c(l[1])])), props: () => tab(n.cab, n.linhas.map(l => [c(l[0]), l[2] && !urlBoa(l[1]) ? '`' + c(l[1]) + '`' : c(l[1])])),
      fluxo: () => tab(['Origem', '', 'Processamento', '', 'Destino'], n.linhas.map(l => { const t = l.map(q => q.map(y => y[1] ? '`' + c(y[0]) + '`' : c(y[0])).join('<br>') || 'A definir'); return [t[0], '→', t[1], '→', t[2]]; })), h: () => '## ' + n.x, sub: () => '### ' + n.x, rot: () => '**' + n.x + '**', p: () => n.x,
      kv: () => `**${n.k}:** ${n.codigo ? '`' + n.x + '`' : n.x}`, ul: () => n.itens.map(i => '- ' + i).join('\n'), ol: () => n.itens.map((i, k) => (k + 1) + '. ' + i).join('\n'),
      tab: () => tab(n.cols.map(k => k.rotulo), n.linhas.map(l => n.cols.map(k => k.codigo && c(l[k.id]) ? '`' + c(l[k.id]) + '`' : c(l[k.id])))),
      cod: () => '```\n' + n.x + '\n```'
    })[n.t]()).join('\n\n') + '\n';
  }
  // quem: nome de quem entrou, que aparece como responsável.
  function gerar(d, quem) {
    const erros = validar(d); if (!produto(d && d.produto) || !T.tipos[d.tipo]) return { erros };
    const b = montar(d, quem), i = b.find(n => n.t === 'img');
    // semImagem: o texto que vai quando a imagem não pôde ser gerada.
    return { fluxograma: i ? { svg: F.svg(i.f), drawio: F.drawio(i.f, titulo(d)), largura: i.f.w, altura: i.f.h, imagem: IMAGEM, editavel: EDITAVEL } : null, semImagem: i ? html(b.filter(n => n !== i), true) : null, erros, titulo: titulo(d), caminho: caminho(d), etiquetas: etiquetas(d), html: html(b, false), storage: html(b, true), markdown: markdown(b) };
  }
  return { gerar, validar, historia, ativo, tiposDo, campos, produto, nomePagina, linhasTabela, vazio, T, P };
});
