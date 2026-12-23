/* Monta a pasta ferramenta/, que vai para a Vercel com endereço próprio: a tela de verdade, sem servidor, para um link aberto. Uso: node gerar-demo.js
   Não pede token, não fala com o Confluence e troca os nomes da empresa por inventados. Rode de novo depois de mudar a ferramenta. */
const fs = require('fs'), path = require('path'), de = f => path.join(__dirname, f), pa = f => path.join(__dirname, 'ferramenta', f);
const NOMES = { 'credito-antecipado': 'Adiantamento', 'credito-trabalhador': 'Crédito Pessoal', 'emprestimo-pessoal': 'Empréstimo', bnpl: 'Parcelamento', 'parcela-pix': 'Cartão', fgts: 'Renegociação', 'credito-garantia': 'Crédito com Garantia', consorcio: 'Pagamentos', 'conta-digital': 'Conta Digital', 'seguros-geral': 'Seguros (visão consolidada)', 'seguro-residencial': 'Seguro Casa', 'seguro-celular': 'Seguro Viagem', 'seguro-prestamista': 'Seguro Vida', telco: 'Cadastro Geral', clientes: 'Clientes', 'politica-credito': 'Modelos', atendimento: 'Atendimento', crm: 'Comunicação e CRM', plataforma: 'Plataforma e Padrões' };
const P = structuredClone(require('./dados/produtos.js')), falta = P.produtos.filter(p => !NOMES[p.id]); if (falta.length) throw Error('Dê um nome inventado para: ' + falta.map(p => p.id).join(', '));
// O código interno vira p1, p2...: ele também diz o nome do produto.
const ID = Object.fromEntries(P.produtos.map((p, i) => [p.id, 'p' + (i + 1)])); P.produtos = P.produtos.map(p => ({ id: ID[p.id], nome: NOMES[p.id], area: p.area, tipos: p.tipos })); P.raiz = { nome: 'Documentação do Time', espaco: 'EX', pastaId: '1', site: 'https://jira.exemplo.com' };
const EX = Object.fromEntries(Object.entries(require('./exemplos/exemplos.js')).map(([k, e]) => [k, { ...e, produto: ID[e.produto] }]));
const DEMO = `/* Demonstração: responde no lugar do servidor. Nada sai do navegador. */
(function () {
  var conta = { entrou: true, nome: 'Maria Exemplo', email: 'maria@exemplo.com', aviso: null, podeLembrar: false, erro: null }, real = window.fetch;
  var R = { '/api/estado': [200, conta], '/api/entrar': [200, conta], '/api/sair': [200, conta], '/api/minhas': [200, { docs: [] }], '/api/publicar': [502, { erro: 'Demonstração: aqui nada é publicado. Na ferramenta instalada, a página sairia agora no Confluence, no seu nome.' }] };
  window.fetch = function (u, o) { var r = R[String(u)]; return r ? Promise.resolve(new Response(JSON.stringify(r[1]), { status: r[0], headers: { 'Content-Type': 'application/json' } })) : real.call(window, u, o); };
  addEventListener('DOMContentLoaded', function () { var f = document.createElement('p'); f.id = 'demo'; f.textContent = 'Demonstração com dados inventados. Não escreva nada interno aqui.'; f.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:60;margin:0;padding:6px 14px;border-radius:99px;background:#0c0c0c;color:#fff;font:500 13px/1.4 system-ui,sans-serif;pointer-events:none;width:max-content;max-width:92vw;text-align:center'; document.body.appendChild(f); });
})();
`;
fs.rmSync(pa('.'), { recursive: true, force: true }); for (const d of ['dados', 'exemplos', 'marca']) fs.mkdirSync(pa(d), { recursive: true });
for (const f of ['nucleo.js', 'fluxograma.js', 'marca/compass-uol.png', 'marca/vivo-fundo.png']) fs.copyFileSync(de(f), pa(f));
const troca = (f, de1, por) => { const t = fs.readFileSync(de(f), 'utf8'); if (!de1.test(t)) throw Error(f + ' mudou: confira ' + de1); fs.writeFileSync(pa(f), t.replace(de1, por)); };
troca('contexto.js', /const PISTAS = \[\[[\s\S]*?\]\];/, 'const PISTAS = [];'); troca('dados/templates.js', /da Vivo Fintech/g, 'do time');
if (fs.existsSync(de('apresentacao/vercel.json'))) fs.copyFileSync(de('apresentacao/vercel.json'), pa('vercel.json'));
fs.writeFileSync(pa('dados/produtos.js'), 'window.PRODUTOS = ' + JSON.stringify(P) + ';\n'); fs.writeFileSync(pa('exemplos/exemplos.js'), 'window.EXEMPLOS = ' + JSON.stringify(EX) + ';\n'); fs.writeFileSync(pa('demo.js'), DEMO);
const h = fs.readFileSync(de('index.html'), 'utf8'), i = h.search(/<script[^>]*src="[^"]*dados\/templates\.js"/); if (i < 0) throw Error('index.html mudou: não achei os scripts'); fs.writeFileSync(pa('index.html'), h.slice(0, i) + '<meta name="robots" content="noindex, nofollow">\n    <script src="demo.js"></script>\n    ' + h.slice(i));
console.log('demonstração pronta em ferramenta/');
