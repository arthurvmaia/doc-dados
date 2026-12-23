/* LEITOR DA PASTA DE TRABALHO. Recebe os arquivos da demanda e propõe valores para os campos dos templates.
   Só regras fixas, sem IA e sem rede. Tudo é sugestão: a pessoa revisa antes de aplicar. */
(function (raiz, f) { if (typeof module === 'object') module.exports = f(require('./dados/produtos.js')); else raiz.CONTEXTO = f(raiz.PRODUTOS); })(this, function (P) {
  const PULAR_PASTA = /^(node_modules|\.venv|venv|env|__pycache__|dist|build|target|\.idea|\.vscode|\.terraform|\.pytest_cache|\.ipynb_checkpoints|_provas|\.databricks)$/i;
  const EXT = /\.(py|sql|json|ipynb|md|ya?ml|tf|scala)$/i;
  // Nunca abre: pode ter senha ou dado de cliente. CSV, TXT, XLSX e parquet ficam de fora por não estarem em EXT.
  const SENSIVEL = /(^|[\/\\])\.env|secret|credential|credencia|senha|password|token[^\/\\]*\.json|service[-_]?account|\.pem$|\.key$|package-lock/i;
  const SECUNDARIA = /(^|\/)_[^\/]*\/|(^|[\/_-])(diagnostico|homolog\w*|prova|validar|teste\d*)([\/_.-]|\d)|(^|\/)(original|originais|antes|old|backup|bkp|test|tests|testes|provas?)(\/|[-_.])|antes-/i;
  const MAX = 400 * 1024;
  const interessa = (caminho, tamanho) => /(^|\/)\.git\/config$/.test(caminho) || (EXT.test(caminho) && !SENSIVEL.test(caminho) && !caminho.split('/').slice(0, -1).some(x => PULAR_PASTA.test(x) || x === '.git') && (tamanho == null || tamanho <= MAX));
  const entraNaPasta = nome => !PULAR_PASTA.test(nome) && nome !== '.git';

  const unico = l => [...new Set(l.filter(Boolean))];
  const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nomeDe = c => c.split('/').pop();
  const PISTAS = [['credito-antecipado', /credito[-_ .]?antecipado/], ['credito-trabalhador', /consig|trabalhador|bookkeeping/], ['parcela-pix', /parcela[-_ .]?pix|pix[-_ .]?parcelado/], ['fgts', /fgts/], ['bnpl', /bnpl|crediario/],
    ['consorcio', /consorcio/], ['credito-garantia', /garantia|home[-_ ]?equity/], ['emprestimo-pessoal', /emprestimo/], ['seguro-residencial', /residencial/], ['seguro-prestamista', /prestamista/], ['seguro-celular', /seguro[-_ ]?celular/],
    ['seguros-geral', /seguros?/], ['conta-digital', /conta[-_ ]?digital/], ['atendimento', /atendimento/], ['crm', /mailing|salesforce|crm/], ['telco', /telecom|telco|teradata|(^|[^a-z0-9])4p([^a-z0-9]|$)/]];

  // ---- horário
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], h2 = n => String(n).padStart(2, '0');
  const FUSO = z => !z ? 'UTC' : /sao_paulo|south america/i.test(z) ? 'Brasília' : z;
  function cron(expr, fuso) {
    const fixo = { '@daily': '0 0 * * *', '@hourly': '0 * * * *', '@weekly': '0 0 * * 0', '@monthly': '0 0 1 * *' }[expr] || expr, p = fixo.trim().split(/\s+/), z = ` (${FUSO(fuso)})`;
    if (p.length !== 5) return null;
    const [m, h, dm, mes, ds] = p, n = /^\d+$/, cru = `cron ${fixo}${z}`;
    if (mes !== '*') return cru;
    if (dm === '*' && ds === '*') { const c = m.match(/^\*\/(\d+)$/), k = h.match(/^\*\/(\d+)$/); if (c && h === '*') return `a cada ${c[1]} minutos`; if (n.test(m) && h === '*') return `toda hora, no minuto ${m}`; if (n.test(m) && k) return `a cada ${k[1]} horas, no minuto ${m}${z}`; }
    if (!n.test(m) || !/^\d+(,\d+)*$/.test(h)) return cru;
    const hs = h.split(',').map(x => h2(x) + ':' + h2(m)).join(' e ');
    if (dm === '*' && ds === '*') return `todo dia às ${hs}${z}`;
    if (dm === '*' && /^(1-5|MON-FRI)$/i.test(ds)) return `de segunda a sexta às ${hs}${z}`;
    if (dm === '*' && /^[0-7](,[0-7])*$/.test(ds)) return `toda ${ds.split(',').map(x => DIAS[x % 7]).join(' e ')} às ${hs}${z}`;
    if (ds === '*' && n.test(dm)) return `todo dia ${dm} do mês às ${hs}${z}`;
    return cru;
  }
  function gatilhoADF(r) {
    const u = { Minute: 'minutos', Hour: 'horas', Day: 'dia', Week: 'semana', Month: 'mês' }[r.frequency], s = r.schedule || {}, i = r.interval || 1, z = ` (${FUSO(r.timeZone)})`;
    if (!u) return null; if (/minutos|horas/.test(u)) return `a cada ${i} ${u}`;
    const ini = (r.startTime || '').match(/T(\d\d):(\d\d)/), h = s.hours ? [].concat(s.hours).map(x => h2(x) + ':' + h2([].concat(s.minutes || 0)[0])).join(' e ') : ini ? ini[1] + ':' + ini[2] : null;
    return (i > 1 ? `a cada ${i} ${{ dia: 'dias', semana: 'semanas', mês: 'meses' }[u]}` : u === 'dia' ? 'todo dia' : `toda ${u}`.replace('toda mês', 'todo mês')) + (s.weekDays ? ' (' + s.weekDays.map(x => ({ Sunday: DIAS[0], Monday: DIAS[1], Tuesday: DIAS[2], Wednesday: DIAS[3], Thursday: DIAS[4], Friday: DIAS[5], Saturday: DIAS[6] })[x] || x).join(', ') + ')' : s.monthDays ? ', dia ' + s.monthDays.join(' e ') : '') + (h ? ' às ' + h : '') + z;
  }

  // ---- SQL
  const NOME = '(`[^`\\n]+`|[\\w${}-]+(?:\\{\\{[^}\\n]*\\}\\})?(?:\\.(?:\\{\\{[^}\\n]*\\}\\}|[\\w${}-]+))+)';
  const semComentario = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)--[^\n]*/g, '$1');
  function tabelas(bruto, py) {
    const consts = {}; if (py) for (const m of bruto.matchAll(/^[ \t]*([A-Za-z_]\w*)[ \t]*=[ \t]*f?["']([\w.\-]+)["']/gm)) consts[m[1]] = m[2];
    const s = semComentario(bruto).replace(/\bDISTINCT\s+FROM\b/gi, ' <> ').replace(/\b(EXTRACT|TRIM|SUBSTRING)\s*\([^)]*\)/gi, ' '), fl = py ? 'g' : 'gi';
    const nome = x => { let n = x.replace(/`/g, '').replace(/(^|[^{$])\$?\{(\w+)\}(?!\})/g, (t, a, k) => consts[k] ? a + consts[k] : t); return /(^|[^{])\{[^{]/.test(n) || !n.includes('.') || /\{\{\w+\}\}/.test(n) || /^\w{1,2}\.\w+$/.test(n) || /^system\.|information_schema|\.sql$|\.py$/i.test(n) || /^\d/.test(n.split('.')[0]) && n.split('.').length < 2 ? null : n; };
    const pega = re => [...s.matchAll(new RegExp(re.replace('NOME', NOME), fl))].map(m => ({ n: nome(m[1]), antes: m[0], depois: s.slice(m.index + m[0].length, m.index + m[0].length + 12) }));
    const visoes = pega('\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:MATERIALIZED\\s+)?VIEW\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?NOME'), criadas = pega('\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:EXTERNAL\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?NOME'), gravadas = pega('\\b(?:INSERT\\s+INTO|INSERT\\s+OVERWRITE(?:\\s+TABLE)?|MERGE\\s+INTO|MERGE)\\s+NOME');
    const dest = unico([...visoes, ...criadas, ...gravadas].map(x => x.n));
    const fontes = unico(pega('\\b(?:FROM|JOIN)\\s+NOME').filter(x => !/^\s+import\b/.test(x.depois)).map(x => x.n)).filter(n => !dest.includes(n));
    return { dest, fontes, visoes: visoes.map(x => x.n).filter(Boolean), merge: /\bMERGE\b/.test(s), apaga: /\bDELETE\s+FROM\b/i.test(s) };
  }
  const camada = n => ((n.match(/bronze|silver|gold|raw/i) || [''])[0].toLowerCase()).replace(/^./, x => x.toUpperCase());
  const PESSOAL = /(^|_)(cpf|cnpj|nome|(?:full|first|last|customer|client)_name|email|telefone|celular|phone|endereco|rg|doc|msisdn|nascimento|birth)(_|$)/i;
  const coluna = (n, t, d, tb) => ({ coluna: n, tipo: String(t || '').toUpperCase(), descricao: d || '', pessoal: PESSOAL.test(n) ? 'Sim' : '', tabela: tb || '' });
  function colunas(bruto) {
    const s = bruto.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' ').replace(/(^|\s)--[^\n]*/g, '$1'), r = []; let abertas = 0;   // parêntese que não fecha: ignora, e desiste do arquivo na quinta vez
    for (const m of s.matchAll(new RegExp('\\bCREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:EXTERNAL\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(`[^`\\n]+`|[\\w${}.-]+)\\s*\\(', 'gi'))) {
      let i = m.index + m[0].length, n = 1, tipos = 0, asp = '', at = '', ps = [];
      for (; i < s.length && n; i++) { const c = s[i]; if (asp) { if (c === asp) asp = ''; } else if (c === "'" || c === '"') asp = c; else if (c === '(' || (c === '<' && /(?:STRUCT|ARRAY|MAP)\s*$/i.test(at.slice(-12)) && ++tipos)) n++; else if (c === ')' || (c === '>' && tipos && tipos--)) { n--; if (!n) break; } else if (c === ',' && n === 1) { ps.push(at); at = ''; continue; } at += c; }
      if (n) { if (++abertas > 4) break; continue; }
      ps.push(at);
      for (const p of ps) { const c = p.trim().match(/^`?([A-Za-z_]\w*)`?\s+([A-Za-z]\w*(?:\s*[(<][^)>]*[)>])?)/); if (!c || /^(primary|foreign|constraint|unique|check|partition|like|select)$/i.test(c[1])) continue; const d = p.match(/(?:COMMENT\s+|description\s*=\s*)(['"])(.*?)\1/i); r.push(coluna(c[1], c[2], d && d[2], m[1].replace(/`/g, '').split('.').pop())); }
    }
    return r;
  }

  const texto = a => { if (!/\.ipynb$/i.test(a.caminho)) return a.texto; try { return JSON.parse(a.texto).cells.filter(c => c.cell_type === 'code').map(c => [].concat(c.source).join('')).join('\n'); } catch { return ''; } };

  function extrair(arqs) {
    const r = {}, dags = [], fluxo = [], fontes = [], objetos = [], dic = [], pipes = [], gatilhos = []; let visao = null;
    const por = (campo, valor, origem, conferir) => { if (valor && valor.length && !r[campo]) r[campo] = { campo, valor, origem, conferir: !!conferir }; };
    let falhas = 0; const cada = a => {
      const t = texto(a), py = /\.(py|ipynb|scala)$/i.test(a.caminho), o = a.caminho;
      if (/\.git\/config$/.test(o)) { const u = t.match(/url\s*=\s*(\S+)/); if (u) por('link_codigo', u[1].replace(/^(https?:\/\/)[^/@]*@/, '$1'), o); return; }
      if (/\.md$/i.test(o)) { if (/^(readme|leia-?me)/i.test(nomeDe(o))) { const h = t.match(/^#\s+(.+)$/m); if (h) por('assunto', h[1].replace(/[`*]/g, '').replace(/^[A-Z]+-\d+/, '').replace(/^[\s:|·•-]+/, '').trim(), o, true); } return; }
      if (/\.json$/i.test(o)) {
        let j; try { j = JSON.parse(t.replace(/^\ufeff/, '')); } catch { return; }
        const pr = j && j.properties;
        if (pr && Array.isArray(pr.activities)) pipes.push({ nome: j.name, desc: pr.description, usa: [...t.matchAll(/"referenceName"\s*:\s*"([^"]+)"\s*,\s*"type"\s*:\s*"PipelineReference"/g)].map(m => m[1]), ativ: pr.activities.map(x => x && x.name).filter(Boolean), o });
        else if (pr && pr.typeProperties && pr.typeProperties.recurrence) gatilhos.push({ txt: gatilhoADF(pr.typeProperties.recurrence), alvos: [].concat(pr.pipelines || []).map(x => x && x.pipelineReference && x.pipelineReference.referenceName), o });
        else { const l = Array.isArray(j) ? j : j && j.schema && (Array.isArray(j.schema) ? j.schema : j.schema.fields); if (Array.isArray(l) && l.length && l.every(x => x && typeof x.name === 'string' && typeof x.type === 'string' && !x.properties)) l.forEach(x => dic.push({ ...coluna(x.name, x.type, x.description, nomeDe(o).replace(/\.json$/i, '').replace(/[-_.]?schema/i, '')), o })); }
        return;
      }
      if (!py && !/\.sql$/i.test(o)) return;
      if (py) {
        const fuso = (t.match(/(?:timezone|tz)\s*=\s*(?:pendulum\.timezone\()?["']([^"']+)["']/) || [])[1];
        if (/from airflow|import airflow/.test(t)) {
          const ids = unico([...t.matchAll(/dag_id\s*=\s*["']([^"']+)["']/g)].map(m => m[1])); if (!ids.length) { const m = t.match(/\bDAG\(\s*["']([^"']+)["']/) || t.match(/@dag\([\s\S]{0,3000}?\)\s{0,20}\ndef\s+(\w+)/); if (m) ids.push(m[1]); }
          const c = t.match(/(?:schedule_interval|schedule|timetable)\s*=\s*(?:CronTriggerTimetable\(|CronDataIntervalTimetable\()?\s*["']([^"']+)["']/), d = t.match(/\bdescription\s*=\s*["']([^"'\n]{15,})["']/);
          if (ids.length) { dags.push({ ids, quando: c && cron(c[1], fuso), o, tarefas: unico([...t.matchAll(/task_id\s*=\s*["']([\w.-]+)["']/g)].map(m => m[1])) }); if (d && !/formato|Data para/i.test(d[1])) por('entregue', d[1], o, true); }
        } else if (/^# Databricks notebook source|\bdbutils\b/m.test(t)) por('_databricks', nomeDe(o).replace(/\.\w+$/, ''), o);
        for (const m of t.matchAll(/SchemaField\(\s*["'](\w+)["']\s*,\s*["'](\w+)["']([^)]*)/g)) { const d = m[3].match(/description\s*=\s*["']([^"']+)/); dic.push({ ...coluna(m[1], m[2], d && d[1]), o }); }
        for (const m of t.matchAll(/StructField\(\s*["'](\w+)["']\s*,\s*(\w+?)Type\(/g)) dic.push({ ...coluna(m[1], m[2]), o });
      }
      const s = tabelas(t, py), alvos = py ? unico([...s.dest, ...[...t.matchAll(/(?:destination_table|destination_project_dataset_table)\s*=\s*f?["']([^"'\n]*\.[^"'\n]+)["']/g)].map(m => m[1])]) : s.dest;
      const baldes = py ? unico([...t.matchAll(/["'](gs:\/\/[\w./-]+[\w-])/g)].map(m => m[1])) : [];
      const modo = /WRITE_TRUNCATE|INSERT\s+OVERWRITE|\.mode\(["']overwrite/i.test(t) && !s.merge ? 'Substitui tudo' : s.merge || (s.apaga && s.dest.length) ? 'Incremental' : '';
      alvos.forEach(d => { objetos.push({ base: '', objeto: d, tipo: s.visoes.includes(d) ? 'View' : 'Tabela', o }); if (!s.visoes.includes(d)) fluxo.push({ origem: [...baldes, ...s.fontes].filter(x => x !== d).slice(0, 4).join(', '), destino: d, camada: camada(d), modo, o }); });
      s.fontes.forEach(n => fontes.push({ n, o }));
      colunas(t).forEach(c => dic.push({ ...c, o }));
      if (!py && s.visoes.length && t.length < 8000) visao = visao || { t: t.trim(), o };
      const pt = !py && t.match(/^[ \t]*PARTITION(?:ED)?[ \t]+BY[ \t]+([^\n;]+)/im), cl = pt && t.match(/^[ \t]*CLUSTER[ \t]+BY[ \t]+([^\n;]+)/im); if (pt && !/OVER\s*\(\s*$/i.test(t.slice(0, pt.index)) && /CREATE/i.test(t)) por('particao', 'Partição: ' + pt[1].trim() + (cl ? '. Cluster: ' + cl[1].trim() : ''), o, true);
    };
    // Arquivo com defeito é pulado e contado; os outros continuam valendo.
    for (const a of arqs) { try { cada(a); } catch { falhas++; } } r._falhas = falhas;
    const un = (l, k) => [...new Map(l.map(x => [k(x), x])).values()], sem = l => l.map(({ o, ...x }) => x), de = l => { const u = unico(l.map(x => x.o)); return u.length > 1 ? `${u[0]} e mais ${u.length - 1}` : u[0]; };
    if (dags.length) {
      const ids = unico(dags.flatMap(d => d.ids)); por('orquestrador', 'Airflow (GCP)', de(dags)); por('pipeline', ids.join(', '), de(dags));
      const c = dags.filter(d => d.quando), q = unico(c.map(d => d.quando)); por('agendamento', q.length === 1 && c.length === dags.length ? q[0] : c.map(d => `${d.ids[0]}: ${d.quando}`).join('; '), de(c));
      if (dags.length === 1 && dags[0].tarefas.length > 1) por('etapas', dags[0].tarefas.slice(0, 15).join('\n'), dags[0].o, true);
    } else if (pipes.length) {
      const usados = new Set(pipes.flatMap(p => p.usa)), raizes = pipes.filter(p => !usados.has(p.nome)), p = raizes.find(x => /^main/i.test(x.nome)) || raizes[0] || pipes[0];
      por('orquestrador', 'Azure Data Factory', p.o); por('pipeline', p.nome, p.o); por('entregue', p.desc, p.o, true); if (p.ativ.length > 1) por('etapas', p.ativ.slice(0, 15).join('\n'), p.o, true);
      r._adf = { campo: '_adf', valor: p.nome };
    } else if (r._databricks) { por('orquestrador', 'Databricks Job', r._databricks.origem); por('pipeline', r._databricks.valor, r._databricks.origem, true); }
    r._gatilhos = gatilhos;
    // A mesma tabela aparece no DDL e na carga: fica uma linha só, com o que cada arquivo souber.
    const juntos = new Map(); for (const x of fluxo) { const y = juntos.get(x.destino); if (!y) juntos.set(x.destino, { ...x }); else { if (!y.origem && x.origem) { y.origem = x.origem; y.o = x.o; } y.modo = y.modo || x.modo; } }
    const fl = [...juntos.values()], ob = un(objetos, x => x.objeto), ft = un(fontes, x => x.n).filter(x => !ob.some(y => y.objeto === x.n)), dc = un(dic, x => x.tabela + '.' + x.coluna).slice(0, 300), vb = l => l.some(x => /\{\{/.test(JSON.stringify(x)));
    if (fl.length) por('fluxo', sem(fl).slice(0, 20), de(fl), vb(fl) || fl.length > 20 || fl.some(x => !x.origem));
    if (ob.length) por('objetos', sem(ob).slice(0, 20), de(ob), vb(ob));
    if (ft.length) por('fontes', ft.slice(0, 30).map(x => x.n).join('\n'), de(ft), vb(ft));
    if (dc.length) { const varias = new Set(dc.map(x => x.tabela)).size > 1; por('dicionario', sem(dc).map(x => ({ ...x, tabela: varias ? x.tabela : '' })), de(dc)); }
    if (visao) { por('consulta', visao.t, visao.o); por('tem_carga', dags.length || pipes.length ? 'Sim' : 'Não, é uma view', visao.o, true); } else if (dags.length || pipes.length) por('tem_carga', 'Sim', de(dags.length ? dags : pipes));
    return r;
  }

  /* arquivos: [{ caminho (relativo à pasta, com /), texto }]. Devolve { pasta, lidos, produto, tipo, sugestoes: [{ campo, valor, origem, conferir }] } */
  function ler(pasta, arquivos) {
    const ord = arquivos.filter(a => interessa(a.caminho)).sort((a, b) => a.caminho.split('/').length - b.caminho.split('/').length || a.caminho.localeCompare(b.caminho));
    const atual = extrair(ord.filter(a => !SECUNDARIA.test(a.caminho))), velho = extrair(ord.filter(a => SECUNDARIA.test(a.caminho)));
    // O que não apareceu nos arquivos atuais vem da cópia antiga, sempre marcado para conferir.
    const r = { ...atual }; for (const k in velho) if (k[0] !== '_' && !r[k]) r[k] = { ...velho[k], conferir: true };
    if (!r.agendamento || atual._adf) { const alvo = (atual._adf || velho._adf || {}).valor, g = [...atual._gatilhos, ...velho._gatilhos].filter(x => x.txt && x.alvos.includes(alvo)), q = unico(g.map(x => x.txt)); if (q.length) r.agendamento = { campo: 'agendamento', valor: q.join('; '), origem: g[0].o, conferir: q.length > 1 || !atual._gatilhos.length }; }
    const cod = /\b(?!UTF|ISO|SHA|RFC)[A-Z]{2,8}-(?!20\d\d\b)\d{2,6}\b/g, naPasta = (pasta.toUpperCase().match(cod) || [])[0], md = ord.find(a => /\.md$/i.test(a.caminho) && /\bNPF-\d+/.test(a.texto)), hist = naPasta || (md && md.texto.match(/\bNPF-\d+/)[0]);
    if (hist) { const o = naPasta ? 'o nome da pasta' : md.caminho; r.historia = { campo: 'historia', valor: `${P.raiz.site}/browse/${hist}`, origem: o, conferir: !naPasta }; }
    // Nome da pasta manda; depois o da DAG ou pipeline; por último caminhos e tabelas. Telco e Seguros só quando não há produto mais específico.
    const acha = t => { const l = PISTAS.map(([id, re]) => [id, (limpa(t || '').match(new RegExp(re.source, 'g')) || []).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); return (l.find(x => !['telco', 'seguros-geral'].includes(x[0])) || l[0] || [])[0]; };
    const melhor = acha(pasta) || acha((r.pipeline || {}).valor) || acha(ord.map(a => a.caminho).join('\n') + JSON.stringify((r.fluxo || {}).valor || '')) || null;
    const cod2 = ord.filter(a => /\.py$/i.test(a.caminho)).map(a => a.texto).join('\n');
    const tipo = /incidente|postmortem/i.test(pasta) ? 'incidente' : /BigQueryToGCS|sftp|SFTP|TeradataOperator|to_teradata/.test(cod2) ? 'exportacao' : r.consulta || (r.objetos && r.objetos.valor.every(x => /gold/i.test(x.objeto))) ? 'gold' : r.pipeline ? 'ingestao' : null;
    return { pasta, lidos: ord.length - atual._falhas - velho._falhas, falhas: atual._falhas + velho._falhas, produto: melhor, tipo, sugestoes: Object.keys(r).filter(k => k[0] !== '_').map(k => r[k]) };
  }
  return { interessa, entraNaPasta, ler, cron, MAX };
});
