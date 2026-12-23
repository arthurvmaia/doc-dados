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
        else if (pr && pr.typeProperties && pr.typeProperties.recurrence) gatilhos.push({ txt: gatilhoADF(pr.typeProperties.recurrence), alvos: [].concat(pr.pipelines || []).map(x => x && x.pipelineReference && x.pipelineReference.referenceName), par: [].concat(pr.pipelines || []).flatMap(x => Object.entries(x && x.parameters || {})).filter(x => typeof x[1] === 'string' && !/senha|passw|secret|token|key/i.test(x[0])).map(x => x.join(' = ')).join(', '), o });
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
      const usados = new Set(pipes.flatMap(p => p.usa)), livres = pipes.filter(p => !usados.has(p.nome)), raizes = livres.length ? livres : pipes, p = raizes.find(x => /^main/i.test(x.nome)) || raizes[0];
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

  /* DETALHES: pipelines filhas, notebooks, parâmetros, tentativas, validações, acessos e avisos. Só copia o que está escrito no código. */
  const LUGAR = { AzureBlobFSLocation: 'Azure Data Lake', AzureBlobStorageLocation: 'Azure Blob Storage', GoogleCloudStorageLocation: 'Google Cloud Storage', AmazonS3Location: 'Amazon S3', SftpLocation: 'SFTP' };
  const FRASE = { GetMetadata: 'confere se o dado existe', Delete: 'limpa o destino antes de gravar', Copy: 'copia os dados', Wait: 'espera antes de seguir', Fail: 'encerra a pipeline com erro', Lookup: 'consulta a configuração', WebActivity: 'chama um serviço externo', ForEach: 'repete os próximos passos para cada item', Until: 'repete os próximos passos até a condição de saída', SqlServerStoredProcedure: 'executa uma procedure', Script: 'executa um script SQL' };
  const txtDe = v => typeof v === 'string' ? v : v && typeof v.value === 'string' ? v.value : '', cr = x => '`' + x + '`', vetor = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
  const curto = (x, n = 220) => x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '...' : x;
  function cabecalhoDoNotebook(a) {
    let md = '';
    if (/\.ipynb$/i.test(a.caminho)) { try { const c = JSON.parse(a.texto).cells.find(x => x.cell_type === 'markdown'); md = c ? [].concat(c.source).join('') : ''; } catch { return {}; } }
    else { const l = a.texto.split(/\r?\n/).slice(0, 60), i = l.findIndex(x => /^# MAGIC %md/.test(x)); if (i >= 0) { const f = l.findIndex((x, k) => k > i && !/^# MAGIC/.test(x)); md = l.slice(i, f < 0 ? l.length : f).map(x => x.replace(/^# MAGIC ?(%md)?/, '').trim()).join('\n'); } }
    const l = md.split('\n').map(x => x.trim()), t = l.findIndex(x => /^#{1,3}\s/.test(x)), ini = l.findIndex((x, k) => k > t && x); if (t < 0) return {};
    const par = []; for (let k = ini; k > 0 && l[k] && !/^#|^\d+\.|^[-*]\s/.test(l[k]); k++) par.push(l[k]);
    return { titulo: l[t].replace(/^#+\s*/, ''), sobre: curto(par.join(' ').replace(/\*\*/g, '').replace(/(^|[.!?]\s+)[^.!?]*:$/, '$1').trim()) };
  }
  // Mensagens de erro que o código levanta de propósito: raise, assert e função própria do tipo exigir(condição, mensagem).
  const arruma = m => curto((m.indexOf('{') > 11 ? m.slice(0, m.indexOf('{')) : m.replace(/\{[^{}]*\}/g, '…')).replace(/\s+/g, ' ').replace(/(?:[\s:(>,;…]|\s(?:e|em|de|entre \d+ e))+$/, ''), 140);
  const ajudantes = t => unico([...t.matchAll(/^def (\w+)\([^)\n]{0,200}\)[^\n]{0,40}:\n[ \t]+if [^\n]{1,200}\n[ \t]+raise /gm)].map(m => m[1]));
  function mensagens(t, aj = ajudantes(t)) {
    const l = [...t.matchAll(/^[ \t]*(?:raise[ \t]+[\w.]+\([ \t]*|assert[ \t][^\n]{1,200}?,[ \t]*)[fr]?(["'])([^\n]{8,200}?)\1/gm)].map(m => m[2]);
    if (aj.length) for (const m of t.matchAll(new RegExp(`^[ \\t]*(?:${aj.join('|')})\\([^\\n]{1,250}?,\\s{0,40}[fr]?(["'])([^\\n]{8,200}?)\\1\\s*[)+\\n]`, 'gm'))) l.push(m[2]);
    return unico(l.map(arruma)).filter(x => x.length > 7);
  }
  // Notebook em partes: cada título de célula vira uma etapa, com o texto ou o comentário que a explica.
  function partes(a) {
    let cs; if (/\.ipynb$/i.test(a.caminho)) { try { cs = JSON.parse(a.texto).cells.map(c => ({ md: c.cell_type === 'markdown', t: [].concat(c.source).join('') })); } catch { return []; } }
    else cs = a.texto.split(/^# COMMAND -+[ \t]*$/m).map(t => { const l = t.trim().split(/\r?\n/).filter(x => !/^# Databricks notebook source/.test(x)), md = /^# MAGIC %md/.test(l[0] || ''); return { md, t: md ? l.map(x => x.replace(/^# MAGIC ?(%md)?/, '')).join('\n') : l.join('\n') }; });
    const r = [], prim = cs.findIndex(x => x.md); let at = null; const junta = x => x.trim().replace(/\s*\n\s*/g, ' ');
    cs.forEach((c, i) => {
      if (i === prim && /^\s*#\s/.test(c.t)) return;   // cabeçalho do notebook, já usado na função
      const tit = c.md ? (c.t.match(/^\s*#{1,4}\s+(.+)$/m) || [])[1] : (c.t.match(/^# DBTITLE \d,(.+)$/m) || [])[1];
      if (tit) r.push(at = { titulo: tit.trim(), sobre: c.md ? junta(c.t.replace(/^\s*#{1,4}\s+.+$/m, '')) : '', t: c.md ? '' : c.t });
      else if (at && c.md) at.sobre = (at.sobre + ' ' + junta(c.t)).trim(); else if (at) at.t += '\n' + c.t;
    });
    for (const p of r) if (!p.sobre) p.sobre = junta((explicacoes(p.t).length === 1 && explicacoes(p.t)[0].txt) || (p.t.replace(/^# (?:DBTITLE|COMMAND|MAGIC).*$/gm, '').match(/^\s*#[ \t]*([^\n#=-][^\n]{20,300})/) || [])[1] || '');
    return r;
  }
  // Explicação que o dev escreveu em cada função.
  const explicacoes = t => [...t.matchAll(/^(?:def|class) (\w+)[^\n]{0,300}:[ \t]*\n[ \t]+[rf]?("""|''')([\s\S]{15,900}?)\2/gm)].map(m => ({ nome: m[1], txt: curto(m[3].trim().split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' '), 400) }));
  function constantes(t) { const c = {}; for (const m of t.matchAll(/^([A-Za-z_]\w*)[ \t]*=[ \t]*f?["']([^"'\n]{1,200})["'][ \t]*(?:#.*)?$/gm)) if (!Object.hasOwn(c, m[1])) c[m[1]] = m[2]; return { c, x: s => { for (let i = 0; i < 4; i++) s = s.replace(/\{(\w+)\}/g, (q, k) => Object.hasOwn(c, k) && c[k].length < 200 && s.length < 9000 ? c[k] : q); return s; } }; }
  function tabelasUsadas(t) {
    const { x, c } = constantes(t), s = semComentario(t), r = new Map(), N1 = '(`[^`\\n]{1,200}`|[\\w${}.-]{3,200})';
    const nome = n => { n = x(n.replace(/`/g, '')); return !n.includes('.') || /^(?:pyspark|google|airflow|datetime|zoneinfo|concurrent|email|dbutils|spark|self)\b/.test(n) || /\.(?:py|sql|json|com|br|functions|types)$/i.test(n) || !/^[\w.${}-]+$/.test(n) || /^\{?\w+\}?\.\w$/.test(n) ? null : n; };
    const poe = (n, uso, juncao) => { n = nome(n); if (!n) return; const y = r.get(n) || { usos: [], juncao: '' }; if (!y.usos.includes(uso)) y.usos.push(uso); y.juncao = y.juncao || juncao || ''; r.set(n, y); };
    for (const m of s.matchAll(new RegExp('\\b(FROM|JOIN)\\s{1,20}' + N1 + '(?:\\s{1,20}(?:AS\\s{1,5})?\\w+)?(?:\\s{1,40}ON\\s{1,20}([^\\n]{3,200}))?', 'g'))) { const an = s.slice(Math.max(0, m.index - 14), m.index).match(/(LEFT|INNER|RIGHT|FULL|CROSS)\s*(?:OUTER\s*)?$/i); poe(m[2], 'Leitura', m[1] === 'JOIN' ? `${an ? an[1].toUpperCase() + ' ' : ''}JOIN${m[3] ? ' ON ' + m[3].trim().replace(/["')\\]+$/, '') : ''}` : ''); }
    for (const [re, uso] of [['\\bMERGE\\s{1,9}INTO\\s{1,9}', 'Gravação (MERGE)'], ['\\bINSERT\\s{1,9}OVERWRITE\\s{1,9}(?:TABLE\\s{1,9})?', 'Gravação (substitui)'], ['\\bINSERT\\s{1,9}INTO\\s{1,9}', 'Gravação (INSERT)'], ['\\bUPDATE\\s{1,9}', 'Atualização'], ['\\bDELETE\\s{1,9}FROM\\s{1,9}', 'Exclusão'], ['\\bCREATE\\s{1,9}(?:OR\\s{1,9}REPLACE\\s{1,9})?TABLE\\s{1,9}(?:IF\\s{1,9}NOT\\s{1,9}EXISTS\\s{1,9})?', 'Criação']]) for (const m of s.matchAll(new RegExp(re + N1, 'g'))) poe(m[1], uso);
    for (const m of s.matchAll(/(?:spark(?:\.read)?\.table|DeltaTable\.forName)\(\s*(?:spark\s*,\s*)?(?:f?["']([^"'\n]{3,200})["']|(\w+))\s*\)/g)) { const v = m[1] || (Object.hasOwn(c, m[2]) && c[m[2]]); if (v) poe(v, 'Leitura'); }
    for (const m of s.matchAll(/saveAsTable\(\s*(?:f?["']([^"'\n]{3,200})["']|(\w+))/g)) { const v = m[1] || (Object.hasOwn(c, m[2]) && c[m[2]]); if (v) poe(v, 'Gravação'); }
    return [...r].slice(0, 25).map(([tabela, y]) => ({ tabela, uso: y.usos.join(', '), juncao: y.juncao }));
  }
  function consultas(t) {
    const { x } = constantes(t), r = [];
    for (const m of t.matchAll(/("""|''')\s{0,40}((?:WITH\s+\w+\s+AS|SELECT|MERGE\s+INTO|INSERT\s+(?:INTO|OVERWRITE)|CREATE\s+(?:OR|TABLE|VIEW|TEMP)|UPDATE\s+\S+\s+SET|DELETE\s+FROM)\b[\s\S]{40,4000}?)\1/g)) {
      const l = x(m[2]).replace(/\s+$/, '').split(/\r?\n/), rec = Math.min(40, ...l.slice(1).filter(y => y.trim()).map(y => y.match(/^\s*/)[0].length)), sql = l.map((y, i) => i ? y.slice(rec) : y).join('\n'), alvo = (sql.match(/^(?:MERGE INTO|INSERT (?:INTO|OVERWRITE)(?: TABLE)?|CREATE (?:OR REPLACE )?(?:TEMPORARY )?(?:TABLE|VIEW)(?: IF NOT EXISTS)?|UPDATE|DELETE FROM)\s+([\w.`${}-]+)/i) || [])[1];
      const verbo = { MERGE: 'Gravação por MERGE', INSERT: 'Gravação', CREATE: 'Criação', UPDATE: 'Atualização', DELETE: 'Exclusão' }[sql.split(/\s/)[0]] || 'Consulta'; if (!r.some(y => y.codigo === sql)) r.push({ titulo: alvo ? `${verbo} em ${alvo.replace(/`/g, '')}` : verbo, codigo: sql });
    }
    return r.sort((a, b) => b.codigo.length - a.codigo.length).slice(0, 4);
  }
  const minutos = x => { const m = String(x || '').match(/^(\d+)\.(\d\d):(\d\d)/); return m ? +m[1] * 1440 + +m[2] * 60 + +m[3] : 0; }, tempo = m => m % 60 ? `${m} min` : `${m / 60} h`;
  // Textos da pasta (história, README): o motivo da demanda e as regras já escritas.
  function escritos(arqs) {
    const r = {}, nota = a => /est[oó]ria|hist[oó]ria|story/i.test(a.caminho) ? 0 : /readme|leia-?me/i.test(a.caminho) ? 1 : 2, por = (campo, valor, o) => { if (valor && !r[campo]) r[campo] = { campo, valor, origem: o, conferir: true }; };
    for (const a of arqs.filter(a => /\.md$/i.test(a.caminho) && !SECUNDARIA.test(a.caminho)).sort((x, y) => nota(x) - nota(y))) {
      const l = a.texto.split(/\r?\n/).map(x => x.trim()), eu = l.find(x => x.length < 1500 && /^(?:eu\s*,?\s+)?como\b.{10,}\b(?:quero|preciso)\b/i.test(x));
      if (eu) por('contexto', curto(eu, 900), a.caminho);
      const i = l.findIndex(x => /^(?:#{1,4}\s*)?(?:\d+[.)]\s*)?regras\b[^.|]{0,50}:?$/i.test(x)); if (i < 0) continue;
      const itens = []; for (let k = i + 1; k < l.length && itens.length < 20; k++) { const x = l[k]; if (/^#/.test(x)) break; if (!x) { if (itens.length && !/^[-*]\s|^\d+[.)]\s/.test(l[k + 1] || '')) break; continue; } if (!/^\|/.test(x)) itens.push(x.replace(/^[-*]\s+|^\d+[.)]\s+/, '').replace(/\*\*/g, '')); }
      if (itens.length > 1 && itens.at(-1).length < 90 && !/[.;!]$/.test(itens.at(-1))) itens.pop();   // título da parte seguinte
      por('regras', itens.join('\n'), a.caminho);
    }
    return r;
  }
  function detalhar(arqs) {
    const pls = new Map(), dss = new Map(), nbs = new Map(), mods = new Map(), dags = [], dp = [], de2 = [], chama = new Map(), r = {}, por = (campo, valor, origem) => { if (valor && valor.length) r[campo] = { campo, valor, origem, conferir: true }; };
    for (const a of arqs) try {
      const o = a.caminho;
      if (/\.json$/i.test(o)) { const j = JSON.parse(a.texto.replace(/^\ufeff/, '')), p = j && j.properties; if (!p || typeof j.name !== 'string') continue;
        if (Array.isArray(p.activities)) { if (!pls.has(j.name)) pls.set(j.name, { nome: j.name, sobre: p.description || '', at: vetor(p.activities), par: p.parameters || {}, vars: Object.keys(p.variables || {}), conc: p.concurrency, o }); }
        else if (p.linkedServiceName && p.type && !dss.has(j.name)) { const l = (p.typeProperties || {}).location || {}, pad = Object.entries(p.parameters || {}).filter(([k, x]) => /bucket|container|file_?system/i.test(k) && x && typeof x.defaultValue === 'string').map(x => x[1].defaultValue)[0]; dss.set(j.name, { nome: j.name, tec: LUGAR[l.type] || p.type, comp: [l.fileSystem, l.container, l.bucketName].find(x => typeof x === 'string') || pad || j.name, ls: p.linkedServiceName.referenceName, o }); }
      } else if (/\.(py|ipynb|scala)$/i.test(o)) { const t = texto(a), nome = nomeDe(o).replace(/\.\w+$/, '');
        if (/from airflow|import airflow/.test(t)) dags.push({ t, o }); else if (/^# Databricks notebook source|\bdbutils\b/m.test(a.texto) && !nbs.has(nome)) nbs.set(nome, { nome, t, o, partes: partes(a), ...cabecalhoDoNotebook(a) }); else if (!mods.has(nome)) mods.set(nome, { nome, t, o, modulo: true }); }
    } catch { /* arquivo com defeito já foi contado na leitura principal */ }
    const usa = new Set(), citados = [], passos = [], tentativas = new Map(), controles = [], acessos = new Map(), copias = [], ordem = [], visto = new Set();
    const acesso = (x, para) => { if (x && !acessos.has(x)) acessos.set(x, para); };
    const anda = (at, dono) => {
      const feitos = new Set(), nomes = new Set(at.map(x => x.name)), fila = [...at], em = [];
      while (fila.length) { let i = fila.findIndex(x => vetor(x.dependsOn).every(d => feitos.has(d.activity) || !nomes.has(d.activity))); if (i < 0) i = 0; const [x] = fila.splice(i, 1); feitos.add(x.name); em.push(x); }
      for (const x of em) {
        const tp = x.typeProperties || {}, falhou = vetor(x.dependsOn).filter(d => String(d.dependencyConditions) === 'Failed').map(d => d.activity), po = x.policy || {}; let f = FRASE[x.type];
        if (x.type === 'DatabricksNotebook') { const n = txtDe(tp.notebookPath).split('/').pop(), nb = nbs.get(n); if (n) { usa.add(n); if (!citados.includes(n)) citados.push(n); f = `roda o notebook ${cr(n)}${nb && nb.titulo ? ` (${nb.titulo})` : ''}`; } if (x.linkedServiceName) acesso(x.linkedServiceName.referenceName, 'Conexão do Data Factory com o Databricks'); }
        const filha = x.type === 'ExecutePipeline' && tp.pipeline && tp.pipeline.referenceName;
        if (filha) f = `executa a pipeline ${cr(filha)}`;
        if (x.type === 'Copy') { const de = dss.get((vetor(x.inputs)[0] || {}).referenceName), pa = dss.get((vetor(x.outputs)[0] || {}).referenceName); if (de && pa) { copias.push({ de, pa }); f = `copia os dados do ${de.tec} para o ${pa.tec}`; } }
        if (f && x.name) passos.push(`${cr(x.name)}: ${falhou.length ? `se ${falhou.map(cr).join(' ou ')} falhar, ` : ''}${x.description ? curto(x.description) : f}`);
        if (f && x.name) {
          const lim = minutos(po.timeout), extra = [lim && `limite de ${tempo(lim)}`, po.retry > 0 && `${po.retry} nova${po.retry > 1 ? 's' : ''} tentativa${po.retry > 1 ? 's' : ''}`].filter(Boolean).join(', '), g = x.description ? curto(x.description) : f, n = x.type === 'DatabricksNotebook' ? txtDe(tp.notebookPath).split('/').pop() : filha;
          de2.push({ componente: dono, etapa: x.name, descricao: g.replace(/^./, y => y.toUpperCase()) + (extra ? ` (${extra})` : ''), depende: vetor(x.dependsOn).map(d => d.activity + ({ Failed: ' (falha)', Completed: ' (terminar)' }[String(d.dependencyConditions)] || '')).join(', '), falha: x.type === 'Fail' ? 'Sempre que é alcançada' : '' });
          if (n) chama.set(n, unico([...(chama.get(n) || []), `${dono} (${x.name})`]));
        }
        if (falhou.length && f) controles.push({ etapa: falhou.join(', '), controle: 'Sucesso da atividade', falha: `Aciona ${cr(x.name)}` });
        if (x.type === 'Fail') controles.push({ etapa: x.name, controle: 'Resultado final da execução', falha: 'A pipeline termina com erro' });
        if (po.retry > 0) { const k = `${po.retry} nova${po.retry > 1 ? 's' : ''} tentativa${po.retry > 1 ? 's' : ''}${po.retryIntervalInSeconds ? `, após ${po.retryIntervalInSeconds % 60 ? po.retryIntervalInSeconds + ' s' : po.retryIntervalInSeconds / 60 + ' min'}` : ''}`; tentativas.set(k, unico([...(tentativas.get(k) || []), x.name])); }
        for (const k of ['activities', 'ifTrueActivities', 'ifFalseActivities', 'defaultActivities']) anda(vetor(tp[k]), dono); vetor(tp.cases).forEach(c => anda(vetor(c.activities), dono));
        if (filha) entra(filha);
      }
    };
    const entra = n => { const p = pls.get(n); if (!p || visto.has(n)) return; visto.add(n); ordem.push(p); anda(p.at, n); };
    const filhas = new Set([...pls.values()].flatMap(p => [...JSON.stringify(p.at).matchAll(/"referenceName":"([^"]+)","type":"PipelineReference"/g)].map(m => m[1]))), livres = [...pls.values()].filter(p => !filhas.has(p.nome)), raizes = livres.length ? livres : [...pls.values()], raiz = raizes.find(p => /^main/i.test(p.nome)) || raizes[0];
    if (raiz) entra(raiz.nome);
    const cads = pls.size ? citados.map(n => nbs.get(n)).filter(Boolean) : dags.length ? [] : [...nbs.values()].slice(0, 8), codigos = [...cads, ...dags.map(d => ({ nome: nomeDe(d.o).replace(/\.\w+$/, ''), t: d.t, o: d.o }))], tec = [], ditas = new Set(), avisos = [], params = [];
    for (const p of ordem) tec.push({ camada: 'Orquestração', tecnologia: 'Azure Data Factory', componente: p.nome, funcao: p.sobre || 'Orquestra a carga' });
    for (const d of dags.slice(0, 10)) { const id = (d.t.match(/dag_id\s*=\s*["']([^"']+)["']/) || d.t.match(/\bDAG\(\s*["']([^"']+)["']/) || [])[1], ds = (d.t.match(/\bdescription\s*=\s*["']([^"'\n]{15,300})["']/) || [])[1]; if (id) tec.push({ camada: 'Orquestração', tecnologia: 'Apache Airflow', componente: id, funcao: ds || 'Agenda e executa a carga' }); }
    for (const n of cads) tec.push({ camada: 'Processamento', tecnologia: 'Azure Databricks', componente: n.nome, funcao: [n.titulo, n.sobre].filter(Boolean).join('. ') || 'Processa os dados' });
    const lugares = new Map(); for (const c of copias) { lugares.set(c.de.nome, [c.de, 'Origem dos arquivos']); if (!lugares.has(c.pa.nome)) lugares.set(c.pa.nome, [c.pa, 'Recebe a cópia dos arquivos']); }
    for (const [d, f] of lugares.values()) { tec.push({ camada: 'Armazenamento', tecnologia: d.tec, componente: d.comp, funcao: f }); acesso(d.ls, `Conexão do Data Factory com o ${d.tec}`); }
    for (const [re, tecnologia, camada2, funcao] of [[/\bteradatasql\b|TeradataOperator|TeradataHook/, 'Teradata', 'Banco de dados', 'Lido ou gravado pela carga'], [/google\.cloud import[^\n]*\bpubsub|PubSub\w*(?:Operator|Sensor)/, 'Google Pub/Sub', 'Mensageria', 'Troca de eventos'], [/google\.cloud import[^\n]*\bbigquery|BigQuery\w*(?:Operator|Hook|Sensor)/, 'BigQuery', 'Armazenamento', 'Consulta e grava tabelas'], [/\bsmtplib\b/, 'SMTP', 'Aviso', 'Envia o e-mail da execução']]) { const c = codigos.filter(x => re.test(x.t)); if (c.length) tec.push({ camada: camada2, tecnologia, componente: unico(c.map(x => x.nome)).slice(0, 3).join(', '), funcao }); }
    for (const c of codigos) {
      const msgs = mensagens(c.t).filter(x => !ditas.has(x) && ditas.add(x));
      if (msgs.length) controles.push({ etapa: c.nome, controle: 'Para se: ' + msgs.slice(0, 6).join('; '), falha: 'A execução termina com erro' });
      for (const m of c.t.matchAll(/secrets\.get\(\s*(?:scope\s*=\s*)?["']([^"'\n]+)["']\s*,\s*(?:key\s*=\s*)?["']([^"'\n]+)["']/g)) acesso(`${m[1]} / ${m[2]}`, `Leitura do segredo pelo notebook ${cr(c.nome)}`);
      for (const m of c.t.matchAll(/\b\w*conn_id\s*=\s*["']([\w.-]+)["']/g)) acesso(m[1], 'Conexão cadastrada no Airflow');
      for (const m of c.t.matchAll(/\bVariable\.get\(\s*["']([\w.-]+)["']/g)) acesso(m[1], 'Variável cadastrada no Airflow');
      if (/\bsmtplib\b/.test(c.t)) avisos.push(`E-mail enviado por ${cr(c.nome)}`); if (/email_on_failure["']?\s*[:=]\s*True/.test(c.t)) avisos.push('E-mail automático do Airflow');
      const rt = c.t.match(/["']?\bretries["']?\s*[:=]\s*(\d+)/), at = c.t.match(/retry_delay["']?\s*[:=]\s*(?:\w+\.)?timedelta\(\s*(minutes|seconds|hours)\s*=\s*(\d+)/); if (rt && +rt[1]) { const k = `${rt[1]}${at ? `, com intervalo de ${at[2]} ${{ minutes: 'min', seconds: 's', hours: 'h' }[at[1]]}` : ''}`; tentativas.set(k, dags.length > 1 ? unico([...(tentativas.get(k) || []), c.nome]) : []); }
      if (!pls.size) for (const m of c.t.matchAll(/widgets\.(?:text|dropdown)\(\s*["'](\w+)["']\s*,\s*["']([^"'\n]*)["']/g)) params.push({ componente: c.nome, parametro: m[1], padrao: m[2], descricao: '' });
    }
    if (raiz) for (const [k, x] of Object.entries(raiz.par)) params.push({ componente: raiz.nome, parametro: k, padrao: x && x.defaultValue != null && typeof x.defaultValue !== 'object' ? String(x.defaultValue) : '', descricao: x && x.defaultValue == null ? 'Obrigatório' : '' });
    // Por dentro de cada componente
    const regras = [], usadas = [], sqls = [], ditos = new Set();
    for (const p of ordem) for (const [k, x] of [['Arquivo', p.o], ['Função', p.sobre], ['Chamada por', (chama.get(p.nome) || []).join(', ')], ['Execuções simultâneas', p.conc], ['Variáveis', p.vars.join(', ')]]) if (x) dp.push({ componente: p.nome, propriedade: k, valor: String(x) });
    for (const p of ordem.slice(1)) for (const [k, x] of Object.entries(p.par)) params.push({ componente: p.nome, parametro: k, padrao: x && ['string', 'number', 'boolean'].includes(typeof x.defaultValue) ? String(x.defaultValue) : '', descricao: x && x.defaultValue == null ? 'Obrigatório, vem da pipeline que chama' : '' });
    const locais = unico(cads.flatMap(c => [...c.t.matchAll(/^[ \t]*(?:import|from)[ \t]+([\w.]+)/gm)].map(m => m[1].split('.').pop()))).map(n => mods.get(n)).filter(Boolean);
    for (const m of locais) tec.push({ camada: 'Processamento', tecnologia: 'Azure Databricks', componente: m.nome, funcao: 'Módulo Python usado pelos notebooks' });
    for (const c of [...codigos, ...locais]) {
      for (const [k, x] of [['Arquivo', c.o], ['Função', [c.titulo, c.sobre].filter(Boolean).join('. ')], ['Chamado por', (chama.get(c.nome) || []).join(', ')]]) if (x) dp.push({ componente: c.nome, propriedade: k, valor: x });
      const aj = ajudantes(c.t); for (const q of c.partes || []) de2.push({ componente: c.nome, etapa: q.titulo, descricao: curto(q.sobre, 300), depende: '', falha: mensagens(q.t, aj).slice(0, 6).join('; ') });
      if (!c.partes && !c.modulo) { for (const m of c.t.matchAll(/(\w+)\(\s{0,40}task_id\s*=\s*["']([\w.-]+)["']/g)) de2.push({ componente: c.nome, etapa: m[2], descricao: m[1], depende: '', falha: '' }); for (const m of c.t.matchAll(/^[ \t]*@task[^\n]{0,200}\n[ \t]*def (\w+)/gm)) de2.push({ componente: c.nome, etapa: m[1], descricao: 'Função Python (TaskFlow)', depende: '', falha: '' }); }
      for (const e of explicacoes(c.t).slice(0, 25)) if (!ditos.has(e.txt)) { ditos.add(e.txt); regras.push({ componente: c.nome, regra: `${cr(e.nome)}: ${e.txt}` }); }
      tabelasUsadas(c.t).forEach(x => usadas.push({ componente: c.nome, ...x })); consultas(c.t).forEach(x => sqls.push({ componente: c.nome, ...x }));
    }
    if (!pls.size) for (const a of arqs.filter(a => /\.sql$/i.test(a.caminho) && a.texto.length < 6000).slice(0, 8)) { const nome = nomeDe(a.caminho); sqls.push({ componente: nome, titulo: 'Conteúdo do arquivo', codigo: a.texto.trim() }); tabelasUsadas(a.texto).forEach(x => usadas.push({ componente: nome, ...x })); tec.push({ camada: 'Transformação', tecnologia: 'SQL', componente: nome, funcao: ((a.texto.match(/^\s*(?:--|\/\*)\s*(.{10,200})/) || [])[1] || 'Consulta da carga').replace(/\*\/$/, '').trim() }); }
    const o1 = (raiz || codigos[0] || {}).o, oc = (codigos[0] || {}).o || o1;
    if (raiz) por('etapas', passos.slice(0, 25).join('\n'), o1);
    por('tecnologias', tec.slice(0, 20), o1); por('controles', controles.slice(0, 20), oc);
    por('seguranca', [...acessos].slice(0, 25).map(([recurso, requisito]) => ({ recurso, requisito })), oc);
    por('retentativas', [...tentativas].map(([k, l]) => k + (l.length ? ` (${l.join(', ')})` : '')).join('; '), o1); por('aviso', unico(avisos).join('; '), oc);
    por('parametros', params.slice(0, 60).map(x => /senha|passw|secret|token|key/i.test(x.parametro) ? { ...x, padrao: '' } : x), o1);
    por('det_props', dp.slice(0, 80), o1); por('det_etapas', de2.slice(0, 120), o1); por('det_tabelas', usadas.slice(0, 80), oc); por('det_regras', regras.slice(0, 60), oc); por('det_codigo', sqls.slice(0, 16), oc);
    por('ativos', [...ordem.slice(1).map(p => ({ ativo: 'Pipeline chamada', local: p.nome })), ...cads.map(n => ({ ativo: 'Notebook', local: n.o })), ...[...lugares.values()].map(([d]) => ({ ativo: 'Dataset do Data Factory', local: d.nome }))].slice(0, 25), oc);
    return { r, copias };
  }

  /* arquivos: [{ caminho (relativo à pasta, com /), texto }]. Devolve { pasta, lidos, produto, tipo, sugestoes: [{ campo, valor, origem, conferir }] } */
  function ler(pasta, arquivos) {
    const ord = arquivos.filter(a => interessa(a.caminho)).sort((a, b) => a.caminho.split('/').length - b.caminho.split('/').length || a.caminho.localeCompare(b.caminho));
    const atual = extrair(ord.filter(a => !SECUNDARIA.test(a.caminho))), velho = extrair(ord.filter(a => SECUNDARIA.test(a.caminho)));
    // O que não apareceu nos arquivos atuais vem da cópia antiga, sempre marcado para conferir.
    const r = { ...atual }; for (const k in velho) if (k[0] !== '_' && !r[k]) r[k] = { ...velho[k], conferir: true };
    if (!r.agendamento || atual._adf) { const alvo = (atual._adf || velho._adf || {}).valor, g = [...atual._gatilhos, ...velho._gatilhos].filter(x => x.txt && x.alvos.includes(alvo)), q = unico(g.map(x => x.txt)); if (q.length) r.agendamento = { campo: 'agendamento', valor: q.join('; '), origem: g[0].o, conferir: q.length > 1 || !atual._gatilhos.length };
      if (q.length > 1) r.linha_tempo = { campo: 'linha_tempo', valor: [...new Map(g.map(x => [x.txt + x.par, { horario: x.txt.replace(' (Brasília)', ''), evento: `Inicia ${cr(alvo)}${x.par ? `, com ${x.par}` : ''}` }])).values()], origem: g[0].o, conferir: true }; }
    let det = detalhar(ord.filter(a => !SECUNDARIA.test(a.caminho))); const antigo = detalhar(ord.filter(a => SECUNDARIA.test(a.caminho))); if (!Object.keys(det.r).length) det = antigo;
    const esc = escritos(ord); for (const k in det.r) if (k === 'etapas' || !r[k]) r[k] = det.r[k]; for (const k in esc) if (!r[k]) r[k] = esc[k];
    // Origem que faltou: Silver vem da Bronze de mesmo nome; Bronze vem de onde a cópia deixou os arquivos.
    if (r.fluxo) { const fl = r.fluxo.valor.map(x => ({ ...x })), fim = n => n.split('.').pop(), cp = det.copias[0], lugar = d => `${d.tec} (${d.comp})`;
      for (const x of fl) if (!x.origem) { const b = x.camada === 'Silver' && fl.find(y => y.camada === 'Bronze' && fim(y.destino) === fim(x.destino)); x.origem = b ? b.destino : x.camada === 'Bronze' && cp ? lugar(cp.pa) : ''; }
      if (cp && fl.length < 20) fl.unshift({ origem: lugar(cp.de), destino: lugar(cp.pa), camada: 'Raw', modo: '' });
      r.fluxo = { ...r.fluxo, valor: fl }; }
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
