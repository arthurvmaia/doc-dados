/* BACKEND DE TEMPLATES. Um template por TIPO DE ENTREGA; o produto só diz quais tipos usa (ver produtos.js).
   Campo: { id, rotulo, tipo, obrigatorio, ajuda, opcoes, colunas, padrao, cartoes }
   alto: true abre a caixa de texto já grande
   cartoes: true mostra cada linha da tabela como um bloco, bom para texto comprido
   tipo: texto | local (endereço ou caminho) | bloco (código) | longo | lista (um item por linha) | passos (lista numerada) | escolha | data | link | codigo | tabela
   secao: na doc, o campo abre uma seção numerada própria, com esse nome
   resumo: true vai para o quadro do topo | ficha: true vai para a tabela do topo | diagrama: true vira o fluxograma
   ativos: true (na seção) junta links, tabelas e pipeline numa tabela só
   detalhe: true (na seção) agrupa as tabelas pela coluna "componente": uma seção por tecnologia e um item (5.1, 5.2...) por componente
   porTabela: true separa as linhas pela coluna "tabela" | coluna com bloco: true guarda código
   O template vem completo e só o essencial é obrigatório: seção sem nenhum campo preenchido não aparece na doc. */
(function (raiz, f) { if (typeof module === 'object') module.exports = f(); else raiz.TEMPLATES = f(); })(this, function () {
  const col = (id, rotulo, extra) => Object.assign({ id, rotulo }, extra);

  const CABECALHO = [
    { id: 'assunto', rotulo: 'Assunto', tipo: 'texto', obrigatorio: true, ajuda: 'O que é, em poucas palavras. Ex.: Contratos do parceiro. Não repita o produto nem o tipo.' },
    // O responsável não é campo: é quem entrou com a conta e publicou. A data quem mostra é o Confluence.
    { id: 'historia', rotulo: 'História no Jira', tipo: 'link', jira: true, obrigatorio: true, ajuda: 'Cole o link da história.' }
  ];

  const EXTRAS = { id: 'ativos', rotulo: 'Outros ativos', tipo: 'tabela', ajuda: 'Notebook, tópico, função, painel. O que já foi preenchido antes entra sozinho.', colunas: [col('ativo', 'Ativo'), col('local', 'Localização', { codigo: true })] };
  const LINKS = { titulo: 'Ativos e referências', ativos: true, campos: [
    { id: 'link_execucao', rotulo: 'DAG, pipeline ou painel', tipo: 'link' },
    { id: 'link_codigo', rotulo: 'Repositório ou pasta do código', tipo: 'local', ajuda: 'Endereço ou caminho. Ex.: pasta do bucket, repositório.' }, EXTRAS
  ] };
  // Onde a DAG já tem campo próprio, em Execução, aqui ela entra sozinha.
  const ATIVOS = { titulo: LINKS.titulo, ativos: true, campos: LINKS.campos.slice(1) };

  const LAYOUT = { titulo: 'Layout', campos: [
    { id: 'dicionario', rotulo: 'Campos enviados', tipo: 'tabela', obrigatorio: true, ajuda: 'Pode colar direto do Excel ou do BigQuery. Preencha "Tabela" só se houver mais de uma.', colunas: [
      col('coluna', 'Coluna', { codigo: true }), col('tipo', 'Tipo'), col('descricao', 'Descrição'), col('pessoal', 'Dado pessoal?', { opcoes: ['', 'Não', 'Sim'] }), col('tabela', 'Tabela', { codigo: true })] }
  ] };

  const ENTREGUE = { titulo: 'Resumo', campos: [
    { id: 'entregue', rotulo: 'Resumo da entrega', tipo: 'longo', resumo: true, obrigatorio: true, alto: true, ajuda: 'O que existe agora, para quem e para quê. Use quantas linhas precisar.' }
  ] };

  const COMPONENTES = { titulo: 'Tecnologias e horários', campos: [
    { id: 'tecnologias', secao: 'Tecnologias e componentes', cartoes: true, rotulo: 'Tecnologias e componentes', tipo: 'tabela', colunas: [
      col('camada', 'Camada'), col('tecnologia', 'Tecnologia'), col('componente', 'Componente', { codigo: true }), col('funcao', 'Função')] },
    { id: 'linha_tempo', secao: 'Linha do tempo', rotulo: 'Linha do tempo', tipo: 'tabela', ajuda: 'Só se houver mais de um horário no dia. Horário de Brasília.', colunas: [col('horario', 'Horário (Brasília)'), col('evento', 'Evento')] }
  ] };

  const CONTROLES = { id: 'controles', secao: 'Controles de qualidade', cartoes: true, rotulo: 'Controles de qualidade', tipo: 'tabela', ajuda: 'O que é conferido e o que acontece quando dá errado.', colunas: [
    col('etapa', 'Etapa'), col('controle', 'Controle'), col('falha', 'Resultado em falha')] };
  const SEGURANCA = [
    { id: 'seguranca', secao: 'Segurança e acessos', cartoes: true, rotulo: 'Segurança e acessos', tipo: 'tabela', ajuda: 'Permissões, contas de serviço, máscaras. O nome do segredo pode; o valor, nunca.', colunas: [col('recurso', 'Recurso'), col('requisito', 'Requisito')] },
    { id: 'governanca', secao: 'Governança', cartoes: true, rotulo: 'Governança', tipo: 'tabela', ajuda: 'O que segue o padrão da Vivo Fintech e o que ainda é desvio.', colunas: [
      col('ativo', 'Ativo'), col('status', 'Status', { opcoes: ['Conforme', 'Desvio'], status: true }), col('obs', 'Observação')] }
  ];
  const QUALIDADE = { titulo: 'Qualidade e segurança', campos: [CONTROLES, ...SEGURANCA] };

  const AGENDA = [
    { id: 'orquestrador', rotulo: 'Onde roda', tipo: 'escolha', obrigatorio: true, opcoes: ['Airflow (GCP)', 'Azure Data Factory', 'Databricks Job', 'Streaming (Event Hub ou Pub/Sub)', 'Cloud Function ou Cloud Run', 'Outro'] },
    { id: 'pipeline', rotulo: 'Nome da DAG, pipeline ou job', tipo: 'codigo', obrigatorio: true },
    { id: 'link_execucao', rotulo: 'Link da DAG, pipeline ou job', tipo: 'link', ajuda: 'O endereço no Airflow, Data Factory ou Databricks.' },
    { id: 'agendamento', rotulo: 'Frequência e horário', tipo: 'texto', obrigatorio: true, ajuda: 'Com o fuso. Ex.: todo dia às 06:00 (Brasília), dados do dia anterior.' },
    { id: 'retentativas', rotulo: 'Retentativas', tipo: 'texto', ajuda: 'Ex.: 2, com intervalo de 10 minutos.' },
    { id: 'aviso', rotulo: 'Quem é avisado se falhar', tipo: 'texto', ajuda: 'Ex.: e-mail do time, canal no Teams.' }
  ];

  const comp = col('componente', 'Componente', { codigo: true });
  // Quantos componentes a demanda tiver: job, notebook, DAG, pipeline, função, tópico. O nome repete o de "Tecnologias e componentes".
  const DETALHE = { titulo: 'Detalhe por componente', detalhe: true, campos: [
    { id: 'det_props', cartoes: true, rotulo: 'Propriedades', tipo: 'tabela', ajuda: 'Uma linha por informação. Ex.: agendamento, cluster, conta que executa, endereço, autenticação.', colunas: [comp, col('propriedade', 'Propriedade'), col('valor', 'Valor')] },
    { id: 'det_etapas', cartoes: true, rotulo: 'Etapas', tipo: 'tabela', ajuda: 'O que cada job, notebook ou DAG faz por dentro, na ordem.', colunas: [comp, col('etapa', 'Etapa'), col('descricao', 'Descrição'), col('depende', 'Depende de'), col('falha', 'Falha quando')] },
    { id: 'parametros', cartoes: true, rotulo: 'Parâmetros', tipo: 'tabela', ajuda: 'O que dá para mudar ao rodar. Nunca escreva senha aqui.', colunas: [comp, col('parametro', 'Parâmetro', { codigo: true }), col('padrao', 'Valor padrão', { codigo: true }), col('descricao', 'Descrição')] },
    { id: 'det_tabelas', cartoes: true, rotulo: 'Tabelas usadas', tipo: 'tabela', colunas: [comp, col('tabela', 'Tabela', { codigo: true }), col('uso', 'Uso'), col('juncao', 'Junção', { codigo: true })] },
    { id: 'det_regras', cartoes: true, rotulo: 'Regras', tipo: 'tabela', ajuda: 'Filtros, deduplicação, conversões, critérios. Uma por linha.', colunas: [comp, col('regra', 'Regra')] },
    { id: 'det_codigo', cartoes: true, rotulo: 'Consultas e exemplos', tipo: 'tabela', ajuda: 'SQL principal, filtro, evento publicado ou chamada.', colunas: [comp, col('titulo', 'Título'), col('codigo', 'Código', { bloco: true })] }
  ] };
  const ESQUEMA = { titulo: 'Schema das tabelas', campos: [Object.assign({}, LAYOUT.campos[0], { rotulo: 'Colunas', obrigatorio: false, porTabela: true })] };
  const CONTEXTO = { titulo: 'Contexto', campos: [{ id: 'contexto', rotulo: 'Por que esta demanda existe', tipo: 'longo', ajuda: 'O problema, o que muda e para quem.' }] };
  const REGRAS = { titulo: 'Regras de negócio', campos: [{ id: 'regras', rotulo: 'Regras gerais', tipo: 'lista', ajuda: 'O que vale para a demanda toda. Uma por linha.' }] };

  const CARGA = { titulo: 'Resumo de carga', campos: [
    { id: 'carga_periodo', rotulo: 'Período dos números', tipo: 'texto', ajuda: 'Ex.: Outubro/2026' },
    { id: 'carga', rotulo: 'Números da carga', tipo: 'tabela', colunas: [
      col('fonte', 'Fonte'), col('linhas', 'Linhas'), col('valor', 'Valor'), col('status', 'Status', { opcoes: ['', 'Sucesso', 'Alerta', 'Falha'], status: true }), col('obs', 'Observação')] },
    { id: 'carga_obs', rotulo: 'Observação sobre os números', tipo: 'longo' }
  ] };

  // Mesmos campos, mas só quando a condição vale. Campo fora da condição some da tela, da validação e da doc.
  const quando = (campo, valor, cs) => cs.map(c => Object.assign({}, c, { mostraSe: { campo, valor } }));

  return {
    cabecalho: CABECALHO,
    tipos: {
      ingestao: { nome: 'Ingestão', quando: 'Dado entrando na plataforma: arquivo de parceiro, banco transacional, API, evento, GCS, Teradata.', secoes: [
        ENTREGUE, CONTEXTO,
        { titulo: 'Visão geral do fluxo', campos: [
          { id: 'etapas', rotulo: 'Etapas', tipo: 'passos', obrigatorio: true, ajuda: 'Uma etapa por linha, na ordem em que acontecem.' },
          { id: 'fluxo', secao: 'Fluxograma', diagrama: true, cartoes: true, rotulo: 'Caminho do dado', tipo: 'tabela', obrigatorio: true, ajuda: 'O fluxograma da página sai daqui.', colunas: [
            col('origem', 'Origem', { codigo: true }), col('destino', 'Destino', { codigo: true }), col('camada', 'Camada', { opcoes: ['', 'Raw', 'Bronze', 'Silver', 'Gold'] }), col('modo', 'Modo de carga', { opcoes: ['', 'Incremental', 'Substitui tudo', 'Acumula histórico', 'Streaming'] })] }] },
        COMPONENTES, REGRAS, { titulo: 'Execução', campos: AGENDA }, DETALHE, ESQUEMA, QUALIDADE, CARGA, ATIVOS] },

      gold: { nome: 'Camada analítica', quando: 'Tabela ou view Gold (ou Silver tratada) para consumo, indicadores ou fechamento.', secoes: [
        ENTREGUE, CONTEXTO,
        { titulo: 'Visão geral do fluxo', campos: [
          { id: 'tem_carga', ficha: true, rotulo: 'Tem carga agendada?', tipo: 'escolha', obrigatorio: true, opcoes: ['Sim', 'Não, é uma view'], ajuda: 'View lógica não tem DAG nem horário.' },
          ...quando('tem_carga', 'Sim', [{ id: 'etapas', rotulo: 'Etapas', tipo: 'passos', ajuda: 'Uma etapa por linha, na ordem em que acontecem.' }]),
          { id: 'fontes', secao: 'Fluxograma', diagrama: true, rotulo: 'Tabelas de origem', tipo: 'lista', obrigatorio: true, ajuda: 'Uma por linha. O fluxograma da página sai daqui.' }] },
        { titulo: 'Tabelas e views', campos: [
          { id: 'objetos', cartoes: true, rotulo: 'Objetos entregues', tipo: 'tabela', obrigatorio: true, colunas: [
            col('base', 'Base'), col('objeto', 'Tabela ou view', { codigo: true }), col('tipo', 'Tipo', { opcoes: ['', 'Tabela', 'View', 'View materializada'] })] },
          { id: 'grao', rotulo: 'Cada linha representa', tipo: 'texto', obrigatorio: true, ajuda: 'Ex.: uma apólice por mês de fechamento.' },
          { id: 'particao', rotulo: 'Partição e cluster', tipo: 'texto' }] },
        { titulo: 'Regras de negócio', campos: [
          { id: 'regras', rotulo: 'Regras aplicadas', tipo: 'lista', obrigatorio: true, ajuda: 'Filtros, deduplicação, de-para, critérios de entrada e saída. Uma por linha.' },
          { id: 'consulta', rotulo: 'Consulta principal', tipo: 'bloco', ajuda: 'O SQL da view ou da carga, se ajudar quem for manter.' },
          { id: 'validado', rotulo: 'Quem validou as regras', tipo: 'texto' }] },
        COMPONENTES, { titulo: 'Execução', campos: quando('tem_carga', 'Sim', AGENDA) }, DETALHE, ESQUEMA,
        { titulo: QUALIDADE.titulo, campos: [...quando('tem_carga', 'Sim', [CONTROLES]), ...SEGURANCA] }, CARGA, ATIVOS] },

      exportacao: { nome: 'Envio e exportação', quando: 'Dado saindo: mailing, régua de cobrança, arquivo para parceiro, carga no Teradata ou no CRM.', secoes: [
        ENTREGUE, CONTEXTO,
        { titulo: 'Visão geral do fluxo', campos: [
          { id: 'etapas', rotulo: 'Etapas', tipo: 'passos', obrigatorio: true, ajuda: 'Uma etapa por linha, na ordem em que acontecem.' },
          { id: 'fontes', secao: 'Fluxograma', diagrama: true, rotulo: 'Tabelas de origem', tipo: 'lista', obrigatorio: true, ajuda: 'Uma por linha. O fluxograma da página sai daqui.' }] },
        { titulo: 'Destino', campos: [
          { id: 'destino', rotulo: 'Quem recebe', tipo: 'texto', obrigatorio: true },
          { id: 'canal', rotulo: 'Por onde vai', tipo: 'escolha', obrigatorio: true, opcoes: ['Bucket GCS', 'SFTP', 'Teradata', 'Salesforce Marketing Cloud', 'API', 'E-mail ou Teams', 'Outro'] },
          { id: 'arquivo', rotulo: 'Arquivo, tabela ou endereço de destino', tipo: 'codigo', obrigatorio: true, ajuda: 'Com o padrão de nome. Ex.: atendimento_AAAAMMDD.csv' },
          { id: 'contato', rotulo: 'Contato do destino', tipo: 'texto', ajuda: 'Área ou função, para quando o envio falhar.' }] },
        { titulo: 'Público e regras', campos: [
          { id: 'regras', rotulo: 'Quem entra e quem sai da base', tipo: 'lista', obrigatorio: true }] },
        { titulo: 'Dados pessoais', campos: [
          { id: 'pii', rotulo: 'Leva dado pessoal?', tipo: 'escolha', obrigatorio: true, opcoes: ['Não', 'Sim'] },
          { id: 'pii_protecao', rotulo: 'Quais e como são protegidos', tipo: 'longo', obrigatorio: true, mostraSe: { campo: 'pii', valor: 'Sim' } }] },
        LAYOUT, COMPONENTES, { titulo: 'Execução', campos: AGENDA }, DETALHE, QUALIDADE, CARGA, ATIVOS] },

      painel: { nome: 'Painel e indicador', quando: 'Dashboard, relatório automático ou alerta de indicador.', secoes: [
        ENTREGUE,
        { titulo: 'Uso', campos: [
          { id: 'publico', rotulo: 'Quem usa e para decidir o quê', tipo: 'longo', obrigatorio: true },
          { id: 'ferramenta', ficha: true, rotulo: 'Ferramenta', tipo: 'escolha', obrigatorio: true, opcoes: ['Power BI', 'Databricks', 'Grafana', 'Looker Studio', 'Teams ou e-mail', 'Outra'] },
          { id: 'acesso', rotulo: 'Como pedir acesso', tipo: 'texto', obrigatorio: true }] },
        { titulo: 'Indicadores', campos: [
          { id: 'indicadores', cartoes: true, rotulo: 'Indicadores', tipo: 'tabela', obrigatorio: true, colunas: [col('nome', 'Indicador'), col('significa', 'O que mostra'), col('calculo', 'Como é calculado', { codigo: true })] }] },
        { titulo: 'Dados', campos: [
          { id: 'fontes', rotulo: 'Tabelas de origem', tipo: 'lista', obrigatorio: true },
          { id: 'atualizacao', rotulo: 'Quando atualiza', tipo: 'texto', obrigatorio: true },
          { id: 'regras', rotulo: 'Regras e filtros fixos', tipo: 'lista' },
          { id: 'limites', rotulo: 'Limitações conhecidas', tipo: 'lista' }] },
        LINKS] },

      incidente: { nome: 'Incidente', quando: 'Falha, buraco de dados ou correção em produção que alguém pode precisar repetir.', secoes: [
        { titulo: 'Resumo', campos: [
          { id: 'situacao', ficha: true, rotulo: 'Situação', tipo: 'escolha', obrigatorio: true, opcoes: ['Resolvido', 'Contornado', 'Em aberto'] },
          { id: 'periodo', ficha: true, rotulo: 'Quando aconteceu', tipo: 'texto', obrigatorio: true, ajuda: 'Início e fim, com data e hora.' },
          { id: 'impacto', resumo: true, rotulo: 'Impacto', tipo: 'longo', obrigatorio: true, ajuda: 'O que ficou errado, para quem e em que volume.' }] },
        { titulo: 'Diagnóstico', campos: [
          { id: 'sintoma', rotulo: 'Como apareceu', tipo: 'longo', obrigatorio: true },
          { id: 'afetados', rotulo: 'Tabelas e pipelines afetadas', tipo: 'lista', obrigatorio: true },
          { id: 'causa', rotulo: 'Causa raiz', tipo: 'longo', obrigatorio: true, ajuda: 'Se ainda é hipótese, escreva que é hipótese.' }] },
        { titulo: 'Correção', campos: [
          { id: 'etapas', rotulo: 'O que foi feito', tipo: 'passos', obrigatorio: true },
          { id: 'comandos', rotulo: 'Comandos usados', tipo: 'bloco', ajuda: 'SQL ou script, sem senha nem dado de cliente.' },
          { id: 'validacao', rotulo: 'Como foi conferido', tipo: 'longo', obrigatorio: true }] },
        { titulo: 'Para não repetir', campos: [
          { id: 'pendencias', rotulo: 'Pendências', tipo: 'tabela', colunas: [col('acao', 'Ação'), col('dono', 'Responsável'), col('prazo', 'Prazo')] },
          { id: 'licoes', rotulo: 'O que aprendemos', tipo: 'lista' }] },
        LINKS] },

      estudo: { nome: 'Estudo técnico', quando: 'Spike, discovery, prova de conceito ou proposta de arquitetura.', secoes: [
        { titulo: 'Conclusão', campos: [
          { id: 'conclusao', resumo: true, rotulo: 'O que concluímos', tipo: 'longo', obrigatorio: true, ajuda: 'Comece pela resposta. Quem lê só esta parte precisa sair sabendo a decisão.' },
          { id: 'decisao', ficha: true, rotulo: 'Situação da decisão', tipo: 'escolha', obrigatorio: true, opcoes: ['Aprovada', 'Aguardando decisão', 'Descartada', 'Não se aplica (levantamento)'] }] },
        { titulo: 'Contexto', campos: [
          { id: 'pergunta', rotulo: 'Pergunta que o estudo responde', tipo: 'longo', obrigatorio: true },
          { id: 'premissas', rotulo: 'Premissas e limites', tipo: 'lista' }] },
        { titulo: 'Opções avaliadas', campos: [
          { id: 'opcoes', cartoes: true, rotulo: 'Opções', tipo: 'tabela', ajuda: 'Só se o estudo comparou alternativas.', colunas: [col('opcao', 'Opção'), col('favor', 'A favor'), col('contra', 'Contra'), col('custo', 'Custo ou esforço')] }] },
        { titulo: 'O que foi testado', campos: [
          { id: 'testes', rotulo: 'Testes e resultados', tipo: 'lista' }, { id: 'comandos', rotulo: 'Consulta ou código', tipo: 'bloco' }] },
        { titulo: 'Próximos passos', campos: [{ id: 'proximos', rotulo: 'Próximos passos', tipo: 'passos' }] },
        LINKS] },

      procedimento: { nome: 'Procedimento', quando: 'Passo a passo que outra pessoa vai seguir: configurar, liberar acesso, virar política.', secoes: [
        { titulo: 'Quando usar', campos: [
          { id: 'objetivo', resumo: true, rotulo: 'Para que serve e quando usar', tipo: 'longo', obrigatorio: true },
          { id: 'ambiente', ficha: true, rotulo: 'Ambiente', tipo: 'escolha', obrigatorio: true, opcoes: ['Desenvolvimento', 'Homologação', 'Produção', 'Todos'] }] },
        { titulo: 'Antes de começar', campos: [{ id: 'prereq', rotulo: 'Acessos e pré-requisitos', tipo: 'lista', obrigatorio: true }] },
        { titulo: 'Passo a passo', campos: [
          { id: 'etapas', rotulo: 'Passos', tipo: 'passos', obrigatorio: true }, { id: 'comandos', rotulo: 'Comandos', tipo: 'bloco' }] },
        { titulo: 'Conferir e desfazer', campos: [
          { id: 'validacao', rotulo: 'Como saber que deu certo', tipo: 'longo', obrigatorio: true },
          { id: 'volta', rotulo: 'Como desfazer', tipo: 'longo', obrigatorio: true, ajuda: 'Se não dá para desfazer, diga isso aqui.' }] },
        LINKS] }
    }
  };
});
