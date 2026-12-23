/* Exemplos INVENTADOS, na forma das docs reais do time. Aparecem na tela inicial e são usados nos testes.
   Nunca ponha aqui nome de pessoa, tabela, número ou código de demanda real. */
(function (raiz, f) { if (typeof module === 'object') module.exports = f(); else raiz.EXEMPLOS = f(); })(this, function () {
  return {
    'Camada analítica': { produto: 'seguros-geral', tipo: 'gold', valores: {
      assunto: 'Base mensal de apólices ativas', historia: 'https://exemplo.atlassian.net/browse/DADOS-101',
      entregue: 'Disponibilizei a base mensal de apólices ativas na camada Silver do BigQuery, com uma fotografia por mês que não muda depois de fechada.\nEla reúne clientes únicos, apólices, prêmio e ticket médio por origem e plano.',
      objetos: [{ base: 'Apólices ativas', objeto: 'projeto-exemplo.silver.apolices_ativas_mensal', tipo: 'Tabela' }],
      grao: 'Um agrupamento de origem, produto e plano por mês de referência.', particao: 'Partição por mes_referencia.',
      fontes: '`projeto-exemplo.bronze.vw_apolices`',
      regras: 'Só contratos vigentes: `status` igual a `ATIVA`.\n`data_inicio` anterior à meia-noite da virada do mês.\nContagem distinta de `apolice_id` e `cliente_id`, soma de `valor_premio`.\nPlano sem descrição na origem vira `N/A`.',
      tem_carga: 'Sim', orquestrador: 'Airflow (GCP)', pipeline: 'dag_apolices_ativas_mensal', link_execucao: 'https://airflow.exemplo.com/dags/dag_apolices_ativas_mensal', agendamento: 'Dia 1 de cada mês às 03:00 (Brasília), com a fotografia fechada do mês anterior.',
      etapas: 'Lê a visão de apólices.\nApaga a partição do `mes_referencia` alvo.\nAgrega e grava a nova partição, com a data de processamento em `data_foto`.',
      controles: [{ etapa: 'Origem', controle: 'As duas origens têm linhas no mês', falha: 'A DAG para e a partição do mês fica pendente' }, { etapa: 'Tabela final', controle: 'Total de apólices perto do mês anterior', falha: 'Aviso para o time conferir' }],
      tecnologias: [{ camada: 'Orquestração', tecnologia: 'Apache Airflow', componente: 'dag_apolices_ativas_mensal', funcao: 'Agenda e executa a carga' }, { camada: 'Armazenamento', tecnologia: 'BigQuery', componente: 'projeto-exemplo.silver', funcao: 'Guarda a fotografia de cada mês' }],
      governanca: [{ ativo: 'Tabela apolices_ativas_mensal', status: 'Conforme', obs: 'Nome e camada no padrão' }],
      carga_periodo: 'Outubro/2026', carga: [{ fonte: 'Origem A', linhas: '1.200', valor: 'R$ 24.000,00', status: 'Sucesso', obs: '1.100 clientes' }, { fonte: 'Origem B', linhas: '800', valor: 'R$ 16.000,00', status: 'Sucesso', obs: '750 clientes' }, { fonte: 'Total', linhas: '2.000', valor: 'R$ 40.000,00', status: 'Sucesso', obs: '1.850 clientes' }],
      carga_obs: 'Números fictícios. Aqui, "linhas" são apólices.' } },
    'Ingestão': { produto: 'credito-trabalhador', tipo: 'ingestao', valores: {
      assunto: 'Contratos do parceiro', historia: 'https://exemplo.atlassian.net/browse/DADOS-102',
      entregue: 'Disponibilizei uma base histórica dos contratos enviados pelo parceiro.\nA pipeline extrai e padroniza os atributos que chegam por evento, para apoiar cobrança e análise de risco.',
      fluxo: [{ origem: 'projeto-exemplo.bronze.eventos_contratos', destino: 'projeto-exemplo.silver.contratos_estruturado', camada: 'Silver', modo: 'Incremental' }],
      orquestrador: 'Airflow (GCP)', pipeline: 'dag_contratos_silver', link_execucao: 'https://airflow.exemplo.com/dags/dag_contratos_silver', agendamento: 'Todo dia às 00:00 (Brasília), com os dados do dia anterior (D-1).',
      etapas: 'Lê a tabela Bronze dos eventos.\nConverte o JSON e extrai os campos em colunas.\nApaga o D-1 no destino e insere os registros.',
      controles: [{ etapa: 'Bronze', controle: 'Há eventos do dia anterior', falha: 'A DAG para e avisa o time' }, { etapa: 'Silver', controle: 'Nenhum contrato repetido no dia', falha: 'A carga do dia não é gravada' }],
      linha_tempo: [{ horario: '00:00', evento: 'A DAG inicia e lê os eventos do dia anterior' }, { horario: '00:10 aprox.', evento: 'Silver atualizada' }],
      seguranca: [{ recurso: 'Conta de serviço da DAG', requisito: 'Ler a Bronze e gravar na Silver' }],
      link_codigo: 'bucket-exemplo/dags/contratos' } }
  };
});
