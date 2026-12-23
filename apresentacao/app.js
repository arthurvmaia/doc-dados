(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var palco = $('#palco'), slides = $$('.slide');
  // A ordem é a do HTML. O data-n é só o nome do slide no CSS, por isso não segue a ordem.
  var PASSOS = [0, 1, 0, 5, 1, 3, 3, 3, 1, 0, 0];         // passos extras de cada slide
  var PRODUTO = 5;                                  // posição do slide de escolher o produto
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
  /* ---------- "como funciona": cursor, câmera e troca de tela ----------
     O repouso de cada estado vem das classes (e da posição do cursor, calculada do passo).
     As animações só passam por cima e somem no fim, então interromper nunca deixa estado errado. */
  var como = (function () {
    var janela = $('.cf-janela'), cursor = $('.cf-cursor'), seta = $('svg', cursor), pulso = $('.cf-pulso', cursor);
    var telas = $$('.cf-tela'), legendas = $$('.cf-leg'), barras = $$('.cf-passo i');
    var imagens = $$('.cf-tela > .cf-img'), rodapes = $$('.cf-rod');
    var EASE = 'cubic-bezier(.7,0,.2,1)', SAI = 'cubic-bezier(.2,.8,.2,1)';
    var anims = [], passo = -1;                       // passo -1: fora do slide
    // ponto clicado (ou de descanso) em cada tela, em px da imagem
    var ALVOS = [[1040, 848], [466, 496], [1470, 1022], [700, 612], [1562, 1046], [884, 694]];
    var REVISAR = [1776, 52];                         // botão do topo, na tela de preencher
    var FORM_X = 318;                                 // em pé, onde a câmera vê o formulário

    function num(el, v) { return parseFloat(getComputedStyle(el).getPropertyValue(v)); }
    function quadro(el) { return { x: num(el, '--x'), y: num(el, '--y'), z: num(el, '--z') }; }
    function mapa(q) { return 'scale(' + q.z + ') translate(' + (-q.x) + 'px,' + (-q.y) + 'px)'; }
    function emPe() { return palco.classList.contains('retrato'); }
    function lugar(k, ponto, outro) {
      var tela = telas[k], q = quadro(tela), alvo = ponto || ALVOS[k];
      if (k === 2 || k === 4) {                       // o botão está no rodapé recortado
        var rod = $(emPe() ? '.cf-rod.b' : '.cf-rod.a', tela);
        return 'translate(' + (rod.offsetLeft + (alvo[0] - num(rod, '--ax')) * q.z) + 'px,' +
          (rod.offsetTop + (alvo[1] - num(rod, '--ay')) * q.z) + 'px)';
      }
      if (k === 3 && emPe() && !ponto) q.x = FORM_X;
      if (outro) for (var c in outro) q[c] = outro[c];
      return 'translate(' + (alvo[0] - q.x) * q.z + 'px,' + (alvo[1] - q.y) * q.z + 'px)';
    }
    // quadros: [instante em ms, propriedades, curva até o próximo]
    function animar(el, quadros) {
      var total = quadros[quadros.length - 1][0];
      anims.push(el.animate(quadros.map(function (q) {
        var f = { offset: q[0] / total, easing: q[2] || 'linear' };
        for (var c in q[1]) f[c] = q[1][c];
        return f;
      }), { duration: total }));
    }
    function ler(el, prop) { return getComputedStyle(el)[prop]; }
    function capturar() {
      var a = {
        cursor: ler(cursor, 'transform'),
        telas: telas.map(function (e) { return ler(e, 'opacity'); }),
        legendas: legendas.map(function (e) { return ler(e, 'opacity'); }),
        barras: barras.map(function (e) { return ler(e, 'transform'); }),
        imagens: imagens.map(function (e) { return ler(e, 'transform'); })
      };
      anims.forEach(function (x) { x.cancel(); }); anims = [];
      return a;
    }
    // um pulso e um aperto da seta em cada instante da lista
    function clicar(instantes) {
      var total = instantes[instantes.length - 1] + 380;
      var anel = function (t, o, e, c) { return [t, { opacity: o, transform: 'scale(' + e + ')' }, c]; };
      var tam = function (t, e) { return [t, { transform: 'scale(' + e + ')' }]; };
      var p = [anel(0, 0, .3)], m = [tam(0, 1)];
      instantes.forEach(function (t) {
        p.push(anel(t, 0, .3), anel(t + 1, .9, .3, SAI), anel(t + 360, 0, 1.25));
        m.push(tam(t - 60, 1), tam(t + 40, .82), tam(t + 180, 1));
      });
      p.push(anel(total, 0, 1.25)); m.push(tam(total, 1));
      animar(pulso, p); animar(seta, m);
    }
    // a câmera chega: começa um pouco mais aberta e termina no enquadramento da tela
    function aproximar(k, t) {
      var tela = telas[k], q = quadro(tela), W = janela.clientWidth, H = janela.clientHeight, z = q.z * .93;
      var de = {
        z: z,
        x: Math.max(0, Math.min(1920 - W / z, q.x + W / 2 / q.z - W / 2 / z)),
        y: Math.max(0, Math.min(1140 - H / z, q.y + H / 2 / q.z - H / 2 / z))
      };
      animar($('.cf-img', tela), [[0, { transform: mapa(de) }], [t, { transform: mapa(de) }, SAI], [t + 800, { transform: mapa(q) }]]);
      if (emPe()) return;                             // em pé o rodapé é preso aos cantos e fica parado
      $$('.cf-rod', tela).forEach(function (rod) {
        if (!rod.offsetWidth) return;
        var a = { transformOrigin: '0 100%', transform: 'translateX(' + ((z / q.z - 1) * rod.offsetLeft + z * (q.x - de.x)) + 'px) scale(' + (z / q.z) + ')' };
        animar(rod, [[0, a], [t, a, SAI], [t + 800, { transformOrigin: '0 100%', transform: 'translateX(0px) scale(1)' }]]);
      });
    }
    // em pé, a tela de preencher mostra o formulário, clica e só então vai para a página
    function formulario(t) {
      var q = quadro(telas[3]), de = { x: FORM_X, y: q.y, z: q.z };
      animar(imagens[3], [[0, { transform: mapa(de) }], [t + 780, { transform: mapa(de) }, EASE], [t + 1150, { transform: mapa(q) }]]);
    }
    function mostrar(k, antes) {
      var de = passo;
      passo = k;
      var frente = de >= 0 && k === de + 1;
      var troca = !frente ? 0 : de === 3 ? 560 : 440;   // instante em que a tela muda
      // antes de qualquer leitura de estilo, para a cor do passo mudar junto com a tela
      palco.style.setProperty('--cf-atraso', antes && frente ? troca + 'ms' : '0s');
      if (k < 0) return;
      cursor.style.transform = lugar(k);
      if (!antes || semMovimento.matches) return;
      var fim = lugar(k);
      if (de < 0) {                                   // entrando no slide
        if (k) return;
        var p0 = new DOMMatrix(fim);
        var longe = 'translate(' + (p0.m41 + 190) + 'px,' + (p0.m42 - 150) + 'px)';
        aproximar(0, 200);
        animar(cursor, [[0, { transform: longe, opacity: 0 }], [500, { transform: longe, opacity: 0 }, EASE],
          [1300, { transform: fim, opacity: 1 }]]);
        animar(barras[0], [[0, { transform: emPe() ? 'scaleY(0)' : 'scaleX(0)' }], [500, { transform: emPe() ? 'scaleY(0)' : 'scaleX(0)' }, EASE],
          [1000, { transform: emPe() ? 'scaleY(1)' : 'scaleX(1)' }]]);
        return;
      }
      if (k === de) return;
      var dur = 140;                                  // dissolução curta, sem dois textos por muito tempo

      telas.forEach(function (el, i) {
        var a = antes.telas[i];
        if (!frente) {
          if (i === k) { if (k < de) return; animar(el, [[0, { opacity: a }], [dur, { opacity: 1 }]]); }
          else if (+a > 0) animar(el, k < de ? [[0, { opacity: a }], [dur, { opacity: 0 }]] : [[0, { opacity: a }], [dur, { opacity: a }], [dur + 1, { opacity: 0 }]]);
          return;
        }
        if (i === de) animar(el, [[0, { opacity: a }], [200, { opacity: 1 }], [troca + dur, { opacity: 1 }], [troca + dur + 1, { opacity: 0 }]]);
        else if (i === k) animar(el, [[0, { opacity: a }], [200, { opacity: 0 }], [troca, { opacity: 0 }], [troca + dur, { opacity: 1 }]]);
        else if (+a > 0) animar(el, [[0, { opacity: a }], [120, { opacity: 0 }]]);
      });
      // legenda: uma sai antes de a outra entrar
      var sai = frente ? troca : 0;
      legendas.forEach(function (el, i) {
        var a = antes.legendas[i];
        if (i === k) animar(el, [[0, { opacity: 0 }], [sai + 120, { opacity: 0 }], [sai + 300, { opacity: 1 }]]);
        else if (+a > 0) animar(el, [[0, { opacity: a }], [sai, { opacity: a }], [sai + 110, { opacity: 0 }]]);
      });
      barras.forEach(function (el, i) {
        var a = antes.barras[i], b = ler(el, 'transform');
        if (a !== b) animar(el, [[0, { transform: a }], [troca, { transform: a }, EASE], [troca + (frente ? 500 : 200), { transform: b }]]);
      });

      if (!frente) {                                  // voltar ou pular: rápido e sem clique
        animar(cursor, [[0, { transform: antes.cursor }, SAI], [260, { transform: fim }]]);
        imagens.forEach(function (el, i) {
          var b = ler(el, 'transform');
          if (antes.imagens[i] !== b) animar(el, [[0, { transform: antes.imagens[i] }, SAI], [dur, { transform: b }]]);
        });
        return;
      }

      // 1) clica na tela em que está  2) a tela troca  3) a câmera e o cursor seguem
      var alvo = lugar(de), clique = 240;
      if (de === 3) {                                 // a câmera sobe para mostrar o botão do topo
        var q = quadro(telas[3]), cima = { x: q.x, y: 0, z: q.z };
        alvo = lugar(3, REVISAR, cima);
        clique = 360;
        animar(imagens[3], [[0, { transform: antes.imagens[3] }, EASE], [300, { transform: mapa(cima) }], [troca + dur + 20, { transform: mapa(cima) }]]);
      } else {
        var parada = ler(imagens[de], 'transform');
        if (antes.imagens[de] !== parada) animar(imagens[de], [[0, { transform: antes.imagens[de] }, SAI], [200, { transform: parada }]]);
      }
      var vai = troca + 240, chega = vai + (k === 3 ? 400 : 580);
      animar(cursor, [[0, { transform: antes.cursor }, SAI], [clique - 30, { transform: alvo }],
        [vai, { transform: alvo }, EASE], [chega, { transform: fim }]]);
      // ao chegar no formulário há um segundo clique, no campo
      clicar(k === 3 ? [clique, chega + 30] : [clique]);
      if (k !== 3) aproximar(k, troca);
      else if (emPe()) formulario(troca);
      else aproximar(3, troca);
    }
    return { capturar: capturar, mostrar: mostrar, passo: function () { return passo; } };
  })();

  function pintar() {
    slides.forEach(function (sl, i) {
      var on = i === s; sl.classList.toggle('on', on); sl.inert = !on; sl.setAttribute('aria-hidden', !on);
    });
    var c = 's' + slides[s].dataset.n, antes = como.capturar();
    for (var k = 1; k <= p; k++) c += ' k' + k;
    palco.className = c + (palco.classList.contains('retrato') ? ' retrato' : '');
    como.mostrar(slides[s].dataset.n === '11' ? p : -1, antes);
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
    como.capturar();                                  // para o que estiver em movimento
    palco.classList.add('sem-transicao');
    palco.classList.toggle('retrato', emPe);
    document.body.classList.toggle('retrato', emPe);
    var e = Math.min(innerWidth / W, innerHeight / H);
    palco.style.transform = 'translate(' + (innerWidth - W * e) / 2 + 'px,' + (innerHeight - H * e) / 2 + 'px) scale(' + e + ')';
    escolher(escolhido); medirVoo(); como.mostrar(como.passo());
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
