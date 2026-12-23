/* Demonstração: responde no lugar do servidor. Nada sai do navegador. */
(function () {
  var conta = { entrou: true, nome: 'Maria Exemplo', email: 'maria@exemplo.com', aviso: null, podeLembrar: false, erro: null }, real = window.fetch;
  var R = { '/api/estado': [200, conta], '/api/entrar': [200, conta], '/api/sair': [200, conta], '/api/minhas': [200, { docs: [] }], '/api/publicar': [502, { erro: 'Demonstração: aqui nada é publicado. Na ferramenta instalada, a página sairia agora no Confluence, no seu nome.' }] };
  window.fetch = function (u, o) { var r = R[String(u)]; return r ? Promise.resolve(new Response(JSON.stringify(r[1]), { status: r[0], headers: { 'Content-Type': 'application/json' } })) : real.call(window, u, o); };
  addEventListener('DOMContentLoaded', function () { var f = document.createElement('p'); f.id = 'demo'; f.textContent = 'Demonstração com dados inventados. Não escreva nada interno aqui.'; f.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:60;margin:0;padding:6px 14px;border-radius:99px;background:#0c0c0c;color:#fff;font:500 13px/1.4 system-ui,sans-serif;pointer-events:none;width:max-content;max-width:92vw;text-align:center'; document.body.appendChild(f); });
})();
