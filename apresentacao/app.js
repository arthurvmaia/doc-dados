(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var palco = $('#palco'), slides = $$('.slide');
  // A ordem é a do HTML. O data-n é só o nome do slide no CSS, por isso não segue a ordem.
  var PASSOS = [0, 1, 0, 1, 3, 3, 3, 1, 0, 0];      // passos extras de cada slide
  var PRODUTO = 4;                                  // posição do slide de escolher o produto
  var semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  var s = 0, p = 0;

  /* ---------- dados da demonstração (inventados) ---------- */
  var TEMPLATES = [
    ['Ingestão', ['Resumo', 'Visão geral e fluxograma', 'Detalhe por componente', 'Schema das tabelas', 'Controles de qualidade']],
    ['Camada analítica', ['Resumo', 'Visão geral e fluxograma', 'Regras de negócio', 'Detalhe por componente', 'Schema das tabelas']],
    ['Envio e exportação', ['Resumo', 'Destino', 'Público e regras', 'Dados pessoais', 'Layout', 'Execução']],
    ['Painel e indicador', ['Resumo', 'Uso', 'Indicadores', 'Dados']],
    ['Incidente', ['Resumo', 'Diagnóstico', 'Correção', 'Para não repetir']],
    ['Estudo técnico', ['Conclusão', 'Contexto', 'Opções avaliadas', 'Próximos passos']],
    ['Procedimento', ['Quando usar', 'Antes de começar', 'Passo a passo', 'Conferir e desfazer']]
  ];
  // [área, produto, template sugerido, assunto]
  var PRODUTOS = [
    ['Crédito', 'Crédito Pessoal', 0, 'Pedidos diários'],
    ['Seguros', 'Seguros (visão consolidada)', 1, 'Visão mensal'],
    ['Compartilhados', 'Comunicação e CRM', 2, 'Lista de envio'],
    ['Plataforma', 'Plataforma e Padrões', 6, 'Liberar acesso'],
    ['Conta', 'Conta Digital', 0, 'Cadastros'],
    ['Crédito', 'Pagamentos', 0, 'Propostas']
  ];
  var escolhido = 0;

  /* ---------- árvore (vive nos slides 2, 3 e 4) ---------- */
  var NIVEIS = ['Portfólio de Dados', 'Área de negócio', 'Frente', 'Squad antiga', 'Produto', 'Projeto 2024', 'Entregas', 'Sprint 14', 'Documentação', 'Anexos', 'Versão final (2)'];
  var PASTA = '<svg viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg>';
  var FOLHA = '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/></svg>';
  var arvore = $('#arvore');
  NIVEIS.forEach(function (nome, i) {
    var no = document.createElement('div');
    no.className = 'no' + (i < 3 ? ' fica' : '');
    no.style.setProperty('--i', i);
    no.innerHTML = (i === 2 || i === 10 ? FOLHA : PASTA) + '<span class="txt"><span class="velho">' + nome + '</span>' +
      (i < 3 ? '<span class="novo"></span>' : '') + '</span><small>' + (i < 3 ? '<span class="velho">nível ' + (i + 1) + '</span><span class="novo">' + ['área', 'produto', 'doc'][i] + '</span>' : '<span class="velho">nível ' + (i + 1) + '</span>') + '</small>';
    arvore.appendChild(no);
  });
  var novos = $$('.no .txt .novo', arvore);

  /* ---------- slide 4 ---------- */
  var caixaProdutos = $('#produtos'), caixaTemplates = $('#templates .lista'), marcador = $('#marcador');
  PRODUTOS.forEach(function (pr, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'produto';
    b.innerHTML = '<span>' + pr[1] + '</span><small>' + pr[0] + '</small>';
    b.addEventListener('click', function () { if (s === PRODUTO && i <= PASSOS[PRODUTO]) { p = i; pintar(); } else escolher(i); b.blur(); });
    caixaProdutos.appendChild(b);
  });
  caixaProdutos.insertAdjacentHTML('beforeend', '<p>Produtos ilustrativos</p>');
  TEMPLATES.forEach(function (t) { var d = document.createElement('div'); d.className = 'tpl'; d.textContent = t[0]; caixaTemplates.appendChild(d); });
  var tpls = $$('.tpl', caixaTemplates), botoes = $$('.produto', caixaProdutos);

  function escolher(i) {
    var mudou = i !== escolhido; escolhido = i;
    var pr = PRODUTOS[i], t = TEMPLATES[pr[2]];
    botoes.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
    tpls.forEach(function (d, j) { d.classList.toggle('ativo', j === pr[2]); });
    var alvo = tpls[pr[2]];
    marcador.style.width = alvo.offsetWidth + 'px'; marcador.style.height = alvo.offsetHeight + 'px';
    marcador.style.transform = 'translate(' + alvo.offsetLeft + 'px,' + alvo.offsetTop + 'px)';
    var textos = ['Dados: ' + pr[0], 'Dados | ' + pr[1], t[0] + ' | ' + pr[1] + ' | ' + pr[3] + ' (DADOS-123)'];
    // no slide 3 o exemplo é sempre o primeiro produto
    novos.forEach(function (n, k) { n.textContent = textos[k]; });
    var ol = $('#secoes ol');
    if (mudou || !ol.children.length) {
      ol.innerHTML = t[1].map(function (x, k) { return '<li style="--d:' + (k * 0.06) + 's">' + x + '</li>'; }).join('');
      if (mudou && !semMovimento.matches) {
        $$('li', ol).concat(novos).forEach(function (el, k) {
          el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(k, 5) * 45, fill: 'backwards', easing: 'ease-out' });
        });
      }
    }
  }

  /* ---------- valores que voam do código para o campo ---------- */
  function pos(el) { var x = 0, y = 0; while (el && el !== palco) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; }
  function medirVoo() {
    var form = $('#form');
    // destino sempre calculado com o formulário na posição do slide 5
    var cs = getComputedStyle(palco), fx = parseFloat(cs.getPropertyValue('--fx')), fy = parseFloat(cs.getPropertyValue('--fy'));
    $$('.campo[data-v]', form).forEach(function (c) {
      var val = $('.val', c), mark = $('mark[data-v="' + c.dataset.v + '"]');
      var a = pos(mark), v = pos(val), f = pos(form);
      val.style.setProperty('--dx', (a[0] - (v[0] - f[0] + fx)) + 'px');
      val.style.setProperty('--dy', (a[1] - (v[1] - f[1] + fy)) + 'px');
    });
  }

  /* ---------- estado ---------- */
  function pintar() {
    slides.forEach(function (sl, i) {
      var on = i === s; sl.classList.toggle('on', on); sl.inert = !on; sl.setAttribute('aria-hidden', !on);
    });
    var c = 's' + slides[s].dataset.n;
    for (var k = 1; k <= p; k++) c += ' k' + k;
    palco.className = c + (palco.classList.contains('retrato') ? ' retrato' : '');
    // escolher o produto: os passos do apresentador percorrem os produtos
    escolher(s === PRODUTO ? p : 0);
    var total = 0, feito = 0;
    PASSOS.forEach(function (n, i) { total += n + 1; if (i < s) feito += n + 1; });
    feito += p;
    $('#progresso i').style.transform = 'scaleX(' + (feito / (total - 1)) + ')';
    $('#contador').textContent = (s + 1) + ' / ' + slides.length;
    $('#voltar').disabled = s === 0 && p === 0;
    $('#avancar').disabled = s === slides.length - 1 && p === PASSOS[s];
    if (location.hash !== '#' + (s + 1)) history.replaceState(null, '', '#' + (s + 1));
  }
  function ir(slide, passo) {
    s = Math.max(0, Math.min(slides.length - 1, slide));
    p = semMovimento.matches && passo === 0 ? PASSOS[s] : Math.max(0, Math.min(PASSOS[s], passo));
    // sem movimento, o slide do produto abre no primeiro produto
    if (semMovimento.matches && passo === 0 && s === PRODUTO) p = 0;
    pintar();
  }
  function avancar() { if (p < PASSOS[s]) { p++; pintar(); } else if (s < slides.length - 1) ir(s + 1, 0); }
  function voltar() {
    if (p > 0 && !(semMovimento.matches && s !== PRODUTO)) { p--; pintar(); }
    else if (s > 0) { s--; p = PASSOS[s]; pintar(); }
  }
  function telaCheia() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  }

  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'Enter' && e.target.tagName === 'BUTTON') return;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') avancar();
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') voltar();
    else if (k === 'Home') ir(0, 0);
    else if (k === 'End') ir(slides.length - 1, 0);
    else if (k === 'f' || k === 'F') telaCheia();
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', function (e) { if (e.key === ' ') e.preventDefault(); });
  $('#avancar').addEventListener('click', avancar);
  $('#voltar').addEventListener('click', voltar);
  $('#tela').addEventListener('click', telaCheia);
  var toque = null;
  addEventListener('pointerdown', function (e) { toque = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
  addEventListener('pointerup', function (e) {
    if (!toque) return;
    var dx = e.clientX - toque[0], dy = e.clientY - toque[1]; toque = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? avancar : voltar)();
  });
  addEventListener('hashchange', function () { var n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== s) ir(n - 1, 0); });

  /* ---------- escala: um palco deitado e um em pé ---------- */
  function ajustar() {
    var emPe = innerWidth / innerHeight < 0.85, W = emPe ? 780 : 1600, H = emPe ? 1688 : 900;
    palco.classList.add('sem-transicao');
    palco.classList.toggle('retrato', emPe);
    document.body.classList.toggle('retrato', emPe);
    var e = Math.min(innerWidth / W, innerHeight / H);
    palco.style.transform = 'translate(' + (innerWidth - W * e) / 2 + 'px,' + (innerHeight - H * e) / 2 + 'px) scale(' + e + ')';
    escolher(escolhido); medirVoo();
    palco.offsetWidth; // aplica sem animar
    palco.classList.remove('sem-transicao');
  }

  var inicial = parseInt(location.hash.slice(1), 10);
  palco.classList.add('sem-transicao');
  ajustar();
  palco.classList.add('sem-transicao');
  // primeira entrada anima a partir do estado vazio
  requestAnimationFrame(function () { palco.classList.remove('sem-transicao'); ir(inicial ? inicial - 1 : 0, 0); });
  addEventListener('resize', function () { ajustar(); });
  if (document.fonts) document.fonts.ready.then(ajustar);
})();
