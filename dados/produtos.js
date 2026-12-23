/* MAPA DE PRODUTOS. Produto -> área da árvore + tipos de doc que ele usa. O primeiro tipo é o sugerido pela tela.
   Produto novo = uma linha nova.
 */
(function (raiz, f) { if (typeof module === 'object') module.exports = f(); else raiz.PRODUTOS = f(); })(this, function () {
  const p = (id, nome, area, tipos) => ({ id, nome, area, tipos });
  return {
    raiz: { nome: 'ST Fintech ART TECH', espaco: 'SF', pastaId: '991626543', subpasta: 'Documentação de Dados', site: 'https://telefonica-vivo-br.atlassian.net' },
    areas: [
      { id: 'credito', nome: 'Crédito' }, { id: 'conta', nome: 'Conta' }, { id: 'seguros', nome: 'Seguros' },
      { id: 'compartilhado', nome: 'Compartilhados' }, { id: 'plataforma', nome: 'Plataforma' }],
    produtos: [
      p('credito-antecipado', 'Crédito Antecipado', 'credito', ['ingestao', 'painel', 'exportacao', 'incidente', 'gold', 'estudo', 'procedimento']),
      p('credito-trabalhador', 'Crédito do Trabalhador', 'credito', ['ingestao', 'painel', 'gold', 'exportacao', 'incidente', 'estudo', 'procedimento']),
      p('emprestimo-pessoal', 'Empréstimo Pessoal', 'credito', ['ingestao', 'exportacao', 'painel', 'gold', 'incidente', 'estudo', 'procedimento']),
      p('bnpl', 'BNPL e Crediário', 'credito', ['ingestao', 'painel', 'exportacao', 'gold', 'incidente', 'estudo', 'procedimento']),
      p('parcela-pix', 'Parcela Pix', 'credito', ['ingestao', 'exportacao', 'painel', 'gold', 'incidente', 'estudo', 'procedimento']),
      p('fgts', 'FGTS Saque-Aniversário', 'credito', ['exportacao', 'ingestao', 'gold', 'painel', 'incidente', 'estudo', 'procedimento']),
      p('credito-garantia', 'Crédito com Garantia', 'credito', ['ingestao', 'gold', 'exportacao', 'painel', 'incidente', 'estudo', 'procedimento']),
      p('consorcio', 'Consórcio', 'credito', ['ingestao', 'gold', 'exportacao', 'painel', 'incidente', 'estudo', 'procedimento']),
      p('conta-digital', 'Conta Digital', 'conta', ['ingestao', 'painel', 'exportacao', 'gold', 'incidente', 'estudo', 'procedimento']),
      p('seguros-geral', 'Seguros (visão consolidada)', 'seguros', ['gold', 'painel', 'ingestao', 'exportacao', 'incidente', 'estudo', 'procedimento']),
      p('seguro-residencial', 'Seguro Residencial', 'seguros', ['ingestao', 'painel', 'gold', 'exportacao', 'incidente', 'estudo', 'procedimento']),
      p('seguro-celular', 'Seguro Celular', 'seguros', ['ingestao', 'gold', 'painel', 'exportacao', 'incidente', 'estudo', 'procedimento']),
      p('seguro-prestamista', 'Seguro Prestamista', 'seguros', ['ingestao', 'gold', 'exportacao', 'painel', 'incidente', 'estudo', 'procedimento']),
      p('telco', 'Telco (4P e Teradata)', 'compartilhado', ['ingestao', 'gold', 'incidente', 'exportacao', 'painel', 'estudo', 'procedimento']),
      p('clientes', 'Clientes e Cadastro', 'compartilhado', ['ingestao', 'gold', 'painel', 'exportacao', 'incidente', 'estudo', 'procedimento']),
      p('politica-credito', 'Política e Motor de Crédito', 'compartilhado', ['procedimento', 'ingestao', 'gold', 'incidente', 'estudo', 'exportacao', 'painel']),
      p('atendimento', 'Atendimento', 'compartilhado', ['ingestao', 'painel', 'exportacao', 'gold', 'incidente', 'estudo', 'procedimento']),
      p('crm', 'Comunicação e CRM', 'compartilhado', ['exportacao', 'ingestao', 'gold', 'painel', 'incidente', 'estudo', 'procedimento']),
      p('plataforma', 'Plataforma e Padrões', 'plataforma', ['procedimento', 'estudo', 'ingestao', 'incidente', 'painel', 'gold', 'exportacao'])]
  };
});
