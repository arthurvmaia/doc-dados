/* FLUXOGRAMA: desenha a demanda em raias (orquestração, processamento, dados, integrações) com o que já foi preenchido.
   Sem biblioteca. O mesmo desenho sai em SVG (prévia e imagem da página), draw.io (editável) e Mermaid (markdown). */
(function (raiz, f) { if (typeof module === 'object') module.exports = f(); else raiz.FLUXOGRAMA = f(); })(this, function () {
  const L = 210, VAO = 70, MARGEM = 20, TOPO = 34, FOLGA = 24, MAX = 6;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const limpo = x => String(x || '').trim().replace(/`/g, '');
  const TIPO = { orq: ['#e9f2ff', '#0c66e4'], proc: ['#f3f0ff', '#6e5dc6'], dado: ['#fff7d6', '#b38600'], origem: ['#e9f2ff', '#0c66e4'], outro: ['#efffd6', '#5b7f24'] };
  // Quebra nome técnico em _ . / - e texto em espaço.
  function quebra(t, n, max) {
    const ls = ['']; for (const p of t.match(/[^\s_./-]+[_./-]*|\s+|[_./-]+/g) || []) for (let r = p; r; r = r.slice(n)) { const q = r.slice(0, n); if (ls[ls.length - 1].length + q.trimEnd().length > n) ls.push(''); if (ls[ls.length - 1] || q.trim()) ls[ls.length - 1] += q; }
    const l = ls.map(x => x.trim()).filter(Boolean); return l.length > max ? [...l.slice(0, max - 1), l[max - 1].slice(0, n - 1) + '…'] : l;
  }
  const no = (id, tipo, nome, sub, forma) => { const a = quebra(nome, 25, 3), b = quebra(sub || '', 31, 2); return { id, tipo, nome, forma: forma || 'caixa', a, b, w: L, h: Math.max(56, 22 + a.length * 15 + b.length * 14 + (forma === 'cilindro' ? 12 : 0)) }; };

  function montar(v, caminhos) {
    const tec = (Array.isArray(v.tecnologias) ? v.tecnologias : []).filter(l => l && limpo(l.componente)), nos = new Map(), setas = [], raias = [];
    const liga = (de, pa, extra) => { if (de !== pa && nos.has(de) && nos.has(pa) && !setas.some(s => s.de === de && s.pa === pa)) setas.push({ de, pa, ...extra }); };
    const orq = [], proc = [], outros = [];
    for (const l of tec) { const c = limpo(l.componente), k = limpo(l.camada).toLowerCase(), alvo = /orquestra/.test(k) ? orq : /process|transforma/.test(k) ? proc : /armazen|dado|banco|warehouse/.test(k) ? null : outros; if (alvo && !alvo.some(x => x.c === c)) alvo.push({ c, t: limpo(l.tecnologia) }); }
    if (!orq.length && limpo(v.pipeline) && v.tem_carga !== 'Não, é uma view') orq.push({ c: limpo(v.pipeline), t: limpo(v.orquestrador) });
    const chamam = []; for (const l of Array.isArray(v.det_props) ? v.det_props : []) if (l && /^chamad[oa] por/i.test(limpo(l.propriedade))) for (const q of limpo(l.valor).split(/,\s*/)) chamam.push([q.replace(/\s*\(.*$/, ''), limpo(l.componente)]);
    // Módulo que ninguém chama fica fora do desenho; sem informação de chamada, vale a ordem da lista.
    // Sem processamento à parte, quem orquestra já aparece no meio dos dados: não repete.
    if (!proc.length) for (const c of caminhos) { const i = orq.findIndex(x => x.c === limpo(c.passo)); if (i >= 0) orq.splice(i, 1); }
    const p2 = (chamam.length ? proc.filter(x => chamam.some(y => y[1] === x.c)) : proc).slice(0, MAX), o2 = orq.slice(0, MAX), col = new Map();
    o2.forEach((x, i) => { nos.set('o:' + x.c, no('o:' + x.c, 'orq', x.c, x.t)); col.set('o:' + x.c, i); });
    const usadas = new Set(); for (const x of p2) { const de = chamam.find(y => y[1] === x.c && col.has('o:' + y[0])); let k = de ? col.get('o:' + de[0]) : 0; while (usadas.has(k)) k++; usadas.add(k); const id = 'p:' + x.c; nos.set(id, no(id, 'proc', x.c, x.t)); col.set(id, k); }
    for (const [de, pa] of chamam) { liga('o:' + de, 'o:' + pa); liga('o:' + de, 'p:' + pa); }
    if (!chamam.length) { o2.slice(1).forEach((x, i) => liga('o:' + o2[i].c, 'o:' + x.c)); p2.forEach((x, i) => i ? liga('p:' + p2[i - 1].c, 'p:' + x.c) : o2[0] && liga('o:' + o2[0].c, 'p:' + x.c)); }
    // Dados: cada caminho é [origens, processamento, destinos].
    const fundo = new Map(), par = [], dado = (n, sub, origem) => { n = limpo(n); const id = 'd:' + n; if (n && !nos.has(id)) { const q = !/\s/.test(n) && n.includes('.') ? n.split('.') : [n], m = n.match(/^(.*?)\s*\((.+)\)$/); nos.set(id, m ? no(id, origem ? 'origem' : 'dado', m[2], [m[1], sub].filter(Boolean).join(', '), 'cilindro') : no(id, origem ? 'origem' : 'dado', q[q.length - 1], [q.slice(0, -1).join('.'), q.length < 2 && sub].filter(Boolean).join(', '), 'cilindro')); } return id; };
    for (const c of caminhos.slice(0, 20)) {
      const de = c.origens.filter(limpo).slice(0, MAX).map(x => dado(x, '', true)), pa = c.destinos.filter(limpo).slice(0, MAX).map(x => dado(x, c.camada)); let meio = null;
      if (limpo(c.passo) && !nos.has('o:' + limpo(c.passo))) { meio = 'm:' + limpo(c.passo); if (!nos.has(meio)) nos.set(meio, no(meio, 'proc', limpo(c.passo), limpo(c.sub))); }
      for (const [x, y] of meio ? [...de.map(d => [d, meio]), ...pa.map(d => [meio, d])] : de.flatMap(d => pa.map(e => [d, e]))) { liga(x, y, { rotulo: meio ? '' : limpo(c.modo) }); par.push([x, y]); }
    }
    const ds = [...nos.keys()].filter(k => /^[dm]:/.test(k)); ds.forEach(k => fundo.set(k, 0));
    for (let i = 0; i < Math.min(ds.length, 12); i++) for (const [a, b] of par) if (a !== b && fundo.get(b) < fundo.get(a) + 1 && fundo.get(a) < 8) fundo.set(b, fundo.get(a) + 1);
    ds.forEach(k => { if (nos.get(k).tipo === 'origem' && par.some(x => x[1] === k)) nos.get(k).tipo = 'dado'; });
    outros.slice(0, MAX).forEach((x, i) => { const id = 'x:' + i, dono = 'p:' + x.c; nos.set(id, nos.has(dono) ? no(id, 'outro', x.t, 'usado por ' + x.c) : no(id, 'outro', x.c, x.t)); col.set(id, i); if (nos.has(dono)) { let k = col.get(dono); const oc = new Set([...col].filter(q => q[0].startsWith('x:') && q[0] !== id).map(q => q[1])); while (oc.has(k)) k++; col.set(id, k); liga(dono, id); } });

    let y = MARGEM, larg = 0; const x0 = c => MARGEM + FOLGA + c * (L + VAO);
    const fila = (titulo, ids, cor) => { if (!ids.length) return; const alto = Math.max(...ids.map(k => nos.get(k).h)); for (const k of ids) { const n = nos.get(k); n.x = x0(col.get(k)); n.y = y + TOPO + FOLGA - 6 + (alto - n.h) / 2; larg = Math.max(larg, n.x + n.w); } raias.push({ titulo, y, h: TOPO + alto + 2 * FOLGA - 6, cor }); y += TOPO + alto + 2 * FOLGA + 14; };
    fila('Orquestração' + (o2[0] && o2.every(x => x.t && x.t === o2[0].t) ? `: ${o2[0].t}` : ''), o2.map(x => 'o:' + x.c), 'orq');
    fila('Processamento' + (p2[0] && p2.every(x => x.t && x.t === p2[0].t) ? `: ${p2[0].t}` : ''), p2.map(x => 'p:' + x.c), 'proc');
    fila('Integrações e avisos', [...nos.keys()].filter(k => k.startsWith('x:')), 'outro');
    if (ds.length) {
      const por = []; ds.forEach(k => (por[fundo.get(k)] ??= []).push(k)); const cs = por.filter(Boolean), alturas = cs.map(c => c.reduce((s, k) => s + nos.get(k).h + 20, -20)), alto = Math.max(...alturas);
      cs.forEach((c, i) => { let yy = y + TOPO + FOLGA - 6 + (alto - alturas[i]) / 2; for (const k of c) { const n = nos.get(k); n.x = MARGEM + FOLGA + i * (L + VAO + 30); n.y = yy; yy += n.h + 20; larg = Math.max(larg, n.x + n.w); } });
      const antes = raias.length; raias.push({ titulo: 'Dados', y, h: TOPO + alto + 2 * FOLGA - 6, cor: 'dado', elo: antes > 0 && raias[antes - 1].cor !== 'outro' }); y += TOPO + alto + 2 * FOLGA + 14;
    }
    if (nos.size < 2) return null;
    // Traçado: na mesma raia, de lado; entre raias, descendo. Volta e salto passam por cima.
    const saidas = new Map();
    for (const s of setas) {
      const a = nos.get(s.de), b = nos.get(s.pa), ma = a.y + a.h / 2, mb = b.y + b.h / 2, mesma = raias.find(r => a.y > r.y && a.y < r.y + r.h) === raias.find(r => b.y > r.y && b.y < r.y + r.h);
      if (mesma && b.x > a.x && (a.id[0] === 'd' || a.id[0] === 'm' || b.x - a.x <= L + VAO + 1)) { const mx = a.x + a.w + 18; s.p = Math.abs(ma - mb) < 2 ? [[a.x + a.w, ma], [b.x, mb]] : [[a.x + a.w, ma], [mx, ma], [mx, mb], [b.x, mb]]; }
      else if (mesma) { const t = Math.min(a.y, b.y) - 10; s.p = [[a.x + a.w / 2, a.y], [a.x + a.w / 2, t], [b.x + b.w / 2 - 12, t], [b.x + b.w / 2 - 12, b.y]]; }
      else { const k = saidas.get(s.de) || 0; saidas.set(s.de, k + 1); const xa = a.x + a.w / 2 + k * 16, xb = b.x + b.w / 2, t = b.y - 20 - k * 6; s.p = Math.abs(xa - xb) < 2 ? [[xa, a.y + a.h], [xb, b.y]] : [[xa, a.y + a.h], [xa, t], [xb, t], [xb, b.y]]; }
    }
    return { nos: [...nos.values()], setas, raias, w: larg + FOLGA + MARGEM, h: y - 14 + MARGEM };
  }

  function svg(f) {
    const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}" width="${f.w}" height="${f.h}" role="img" aria-label="Fluxograma da demanda" font-family="Segoe UI, Arial, sans-serif"><defs><marker id="fx-seta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#44546f"/></marker></defs><rect width="${f.w}" height="${f.h}" fill="#ffffff"/>`];
    for (const r of f.raias) { const [cl, es] = TIPO[r.cor]; o.push(`<rect x="${MARGEM}" y="${r.y}" width="${f.w - 2 * MARGEM}" height="${r.h}" rx="6" fill="#ffffff" stroke="${es}" stroke-opacity=".45"/><path d="M${MARGEM} ${r.y + 26}V${r.y + 6}a6 6 0 0 1 6-6H${f.w - MARGEM - 6}a6 6 0 0 1 6 6V${r.y + 26}z" fill="${cl}"/>`); if (r.elo) o.push(`<path d="M${f.w / 2} ${r.y - 14}V${r.y - 1}" stroke="#44546f" stroke-width="1.4" marker-end="url(#fx-seta)"/>`); }
    for (const s of f.setas) o.push(`<path d="M${s.p.map(q => q.join(' ')).join('L')}" fill="none" stroke="#44546f" stroke-width="1.4" marker-end="url(#fx-seta)"/>`);
    // Título depois das setas, com contorno da cor da raia: a linha passa por trás do texto.
    for (const r of f.raias) o.push(`<text x="${MARGEM + 12}" y="${r.y + 18}" font-size="12.5" font-weight="600" fill="#172b4d" stroke="${TIPO[r.cor][0]}" stroke-width="6" paint-order="stroke">${esc(r.titulo)}</text>`);
    for (const n of f.nos) {
      const [cl, es] = TIPO[n.tipo], cx = n.x + n.w / 2, cil = n.forma === 'cilindro', alt = n.a.length * 15 + n.b.length * 14; let ty = n.y + (n.h - alt) / 2 + 11 + (cil ? 5 : 0);
      o.push(cil ? `<path d="M${n.x} ${n.y + 8}a${n.w / 2} 8 0 0 1 ${n.w} 0v${n.h - 16}a${n.w / 2} 8 0 0 1 -${n.w} 0z" fill="${cl}" stroke="${es}"/><path d="M${n.x} ${n.y + 8}a${n.w / 2} 8 0 0 0 ${n.w} 0" fill="none" stroke="${es}"/>` : `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${cl}" stroke="${es}"/>`);
      for (const t of n.a) { o.push(`<text x="${cx}" y="${ty}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#172b4d">${esc(t)}</text>`); ty += 15; }
      for (const t of n.b) { o.push(`<text x="${cx}" y="${ty}" text-anchor="middle" font-size="11" fill="#44546f">${esc(t)}</text>`); ty += 14; }
    }
    // Rótulo por último, com fundo branco: nunca fica atrás de linha.
    for (const s of f.setas) if (s.rotulo) { const i = s.p.length - 2, [x1, y1] = s.p[i], [x2] = s.p[i + 1], ls = quebra(s.rotulo, 11, 2), mx = (x1 + x2) / 2 - 3; ls.forEach((t, k) => o.push(`<text x="${mx}" y="${y1 - 7 - (ls.length - 1 - k) * 12}" text-anchor="middle" font-size="10.5" fill="#44546f" stroke="#ffffff" stroke-width="4" paint-order="stroke">${esc(t)}</text>`)); }
    return o.join('') + '</svg>';
  }

  function drawio(f, titulo) {
    const c = [], g = (x, y, w, h) => `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/>`, num = new Map(f.nos.map((n, i) => [n.id, 'n' + i]));
    f.raias.forEach((r, i) => c.push(`<mxCell id="r${i}" value="${esc(r.titulo)}" style="swimlane;collapsible=0;startSize=26;html=0;rounded=1;arcSize=2;fillColor=${TIPO[r.cor][0]};strokeColor=${TIPO[r.cor][1]};align=left;spacingLeft=8;" vertex="1" parent="1">${g(MARGEM, r.y, f.w - 2 * MARGEM, r.h)}</mxCell>`));
    for (const n of f.nos) c.push(`<mxCell id="${num.get(n.id)}" value="${esc([...n.a, ...n.b].join('\n')).replace(/\n/g, '&#10;')}" style="${n.forma === 'cilindro' ? 'shape=cylinder3;boundedLbl=1;size=8' : 'rounded=1;arcSize=12'};whiteSpace=wrap;html=0;fontSize=12;fillColor=${TIPO[n.tipo][0]};strokeColor=${TIPO[n.tipo][1]};" vertex="1" parent="1">${g(n.x, n.y, n.w, n.h)}</mxCell>`);
    f.setas.forEach((s, i) => c.push(`<mxCell id="s${i}" value="${esc(s.rotulo || '')}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=0;fontSize=10;strokeColor=#44546f;" edge="1" parent="1" source="${num.get(s.de)}" target="${num.get(s.pa)}"><mxGeometry relative="1" as="geometry"/></mxCell>`));
    return `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="doc-dados"><diagram id="fluxo" name="${esc(titulo || 'Fluxograma')}"><mxGraphModel grid="1" gridSize="10" page="0" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${c.join('')}</root></mxGraphModel></diagram></mxfile>\n`;
  }
  function mermaid(f) {
    const num = new Map(f.nos.map((n, i) => [n.id, 'n' + i])), q = s => String(s).replace(/"/g, "'").replace(/[\[\]{}<>|`]/g, ' '), em = r => f.nos.filter(n => n.y > r.y && n.y < r.y + r.h);
    return ['flowchart LR', ...f.raias.flatMap((r, i) => [`  subgraph r${i}["${q(r.titulo)}"]`, ...em(r).map(n => `    ${num.get(n.id)}${n.forma === 'cilindro' ? '[(' : '['}"${q(n.nome)}"${n.forma === 'cilindro' ? ')]' : ']'}`), '  end']), ...f.setas.map(s => `  ${num.get(s.de)} -->${s.rotulo ? `|"${q(s.rotulo)}"|` : ''} ${num.get(s.pa)}`)].join('\n');
  }
  return { montar, svg, drawio, mermaid };
});
