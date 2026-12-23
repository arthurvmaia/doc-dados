/* Confluence de mentira, em memória, com as mesmas rotas que usamos. Recusa título repetido, como o de verdade. */
const http = require('http');
// modo: classico (token fala com o site) | escopo (Basic pelo gateway) | bearer (Bearer pelo gateway). semPermissao: lê mas não cria.
module.exports = ({ modo = 'classico', semPermissao = false } = {}) => { const b = { perder: 0, limitar: 0, pg: [], pastas: [], etiquetas: {}, chamadas: [] }; let n = 100;
  const s = http.createServer(async (q, r) => { const j = (c, o) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); }; let t = ''; for await (const p of q) t += p; const d = t ? JSON.parse(t) : null, u = new URL(q.url, 'http://x'), g0 = u.pathname.startsWith('/ex/confluence/nuvem-1/'), p = u.pathname.replace('/ex/confluence/nuvem-1', ''); b.chamadas.push(q.method + ' ' + p);
    const outra = q.headers.authorization === 'Basic ' + Buffer.from('outra@x.com:tok').toString('base64'); if (b.demora) await new Promise(k => setTimeout(k, b.demora));
    if (p === '/_edge/tenant_info') return j(200, { cloudId: 'nuvem-1' });
    if (g0 !== (modo !== 'classico') || !(outra || q.headers.authorization === (modo === 'bearer' ? 'Bearer tok' : 'Basic ' + Buffer.from('eu@x.com:tok').toString('base64')))) return j(401, {});
    if (p === '/wiki/rest/api/user/current') return b.semNome ? j(403, {}) : j(200, { type: 'known', accountId: outra ? 'eu-2' : 'eu-1', displayName: outra ? 'Outra Pessoa' : 'Dev de Teste' });
    if (/\/operations$/.test(p)) return j(200, { operations: [{ operation: 'read', targetType: 'space' }, ...(semPermissao ? [] : [{ operation: 'create', targetType: 'page' }])] });
    if (p === '/wiki/api/v2/folders/991626543') return j(200, { id: '991626543', title: 'ST Fintech ART TECH', spaceId: '7' });
    if (p === '/wiki/api/v2/spaces') return j(200, { results: u.searchParams.get('keys') === 'SF' && !b.semEspaco ? [{ id: '7' }] : [] });
    if (b.limitar && q.method === 'POST') { b.limitar--; r.setHeader('Retry-After', '30'); return j(429, {}); }
    if (p === '/wiki/api/v2/pages' && q.method === 'GET') { const st = u.searchParams.getAll('status'); if (st.some(x => !['current', 'archived', 'deleted', 'trashed'].includes(x))) return j(400, {}); return j(200, { results: b.pg.filter(x => x.title === u.searchParams.get('title') && st.includes(x.status)) }); }
    const um = p.match(/^\/wiki\/api\/v2\/pages\/(\d+)$/); if (um) { const x = b.pg.find(y => y.id === um[1]); return x && (['current', 'archived'].includes(x.status) || u.searchParams.get('get-draft') === 'true') ? j(200, x) : j(404, {}); }
    if (/direct-children$/.test(p)) { const l = b.pastas.filter(x => x.parentId === p.split('/')[5]).map(x => ({ ...x, type: 'folder' })), i = +(u.searchParams.get('cursor') || 0); return j(200, { results: l.slice(i, i + 2), _links: i + 2 < l.length ? { next: `${g0 ? '/ex/confluence/nuvem-1' : ''}/wiki/api/v2/folders/${p.split('/')[5]}/direct-children?cursor=${i + 2}` } : {} }); }
    const pf = p.match(/^\/wiki\/api\/v2\/folders\/(\d+)$/); if (pf) { const x = b.pastas.find(y => y.id === pf[1]); return x ? j(200, x) : j(404, {}); }
    if (p === '/wiki/api/v2/folders') { const f = { id: String(++n), status: 'current', ...d }; b.pastas.push(f); return j(200, f); }
    if (p === '/wiki/api/v2/pages') { if (d.status === 'current' && b.pg.some(x => ['current', 'archived'].includes(x.status) && x.title === d.title)) return j(400, {}); const g = { id: String(++n), authorId: outra ? 'eu-2' : 'eu-1', ...d, _links: { webui: '/p/' + n } }; b.pg.push(g); if (b.perder) { b.perder--; return r.destroy(); } return j(200, g); }
    const m = p.match(/^\/wiki\/rest\/api\/content\/(\d+)\/label$/); if (m) { b.etiquetas[m[1]] = d.map(x => x.name); return j(200, {}); } j(404, {}); });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok({ b, s, site: 'http://127.0.0.1:' + s.address().port }))); };
