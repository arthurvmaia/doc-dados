# Documentação do Time de Dados

A pessoa escolhe o produto, preenche a tela e revisa e publica a documentação no Confluence, no próprio nome, com o título e o lugar certos. MVP.

## Começar

Precisa do [Node.js](https://nodejs.org) 22.19 ou mais novo. Nada mais para instalar.

1. `git clone` deste repositório, ou [baixe o ZIP](https://github.com/arthurvmaia/doc-dados/archive/refs/heads/main.zip) e extraia.
2. Dois cliques em **`ABRIR.cmd`** (ou `node servidor.js`). A tela abre em http://127.0.0.1:4747.

As documentações em andamento ficam salvas só no navegador de quem usa.

**Preencher com a pasta da demanda** (opcional): escolha a pasta do seu código. A ferramenta lê DAG do Airflow, pipeline do Data Factory, SQL e notebook, e sugere os campos com o arquivo de onde tirou. Você marca o que quer usar. A leitura é feita no navegador e nada é enviado. Ela não abre `.env`, chaves, CSV nem TXT.

## Publicar

Destino: pasta [ST Fintech ART TECH](https://telefonica-vivo-br.atlassian.net/wiki/spaces/SF/folder/991626543/ST+Fintech+ART+TECH), espaço `SF`. Sua conta precisa ter permissão de criar páginas nesse espaço.

1. Crie um token em https://id.atlassian.com/manage-profile/security/api-tokens. O mais simples é **Create API token**. Se a empresa exigir token com escopos, use os da tabela no fim.
2. A primeira tela pede a conta: use o e-mail da Atlassian (o do Jira) e o token. Depois aparecem as suas documentações: os rascunhos deste navegador e as que você já publicou no Confluence.
3. Preencha e clique em **Revisar e publicar**. Leia a página inteira, marque **Revisei e aprovo** e clique em **Publicar**. Ela sai no seu nome e **todo mundo com acesso ao espaço vê na hora.**

Depois de publicada, as mudanças são feitas na página do Confluence. A ferramenta não altera nem apaga página existente.

O token fica só na memória da janela aberta. Com **Lembrar neste computador**, ele fica cifrado pelo Windows em `%LOCALAPPDATA%\doc-dados`, e só o seu usuário abre. **Sair** apaga.

## Criar a árvore (uma pessoa, uma vez)

Antes da primeira publicação, as 5 pastas de área e as 19 páginas de produto precisam existir. Elas ficam dentro de uma subpasta só nossa, então nada do que já está no espaço é tocado.

1. No Confluence, crie à mão a subpasta **Documentação de Dados** dentro de [ST Fintech ART TECH](https://telefonica-vivo-br.atlassian.net/wiki/spaces/SF/folder/991626543/ST+Fintech+ART+TECH).
2. Feche a janela do `ABRIR.cmd`, se estiver aberta. Dois cliques em **`CONECTAR.cmd`** (ou `node conectar.js`). Ele pede o e-mail e o token.
3. Ele confere o acesso **sem criar nada** e mostra o que falta. Se não achar a subpasta pelo nome, pede o link dela. Só cria se você digitar `CRIAR`, e no fim abre a tela já com a sua conta.
4. Mande o arquivo `dados/arvore.json` para quem cuida da ferramenta colocar no repositório: é ele que evita duplicar a árvore no computador dos colegas.

| Mensagem | O que fazer |
|---|---|
| Login recusado | Confira o e-mail e o token. Token vencido também dá isso. |
| Sua conta não enxerga o espaço SF | Peça acesso ao espaço. |
| Lê o espaço, mas não pode criar páginas | Peça a permissão de criar. |
| Sem conexão com o Confluence | Rede ou VPN. O proxy das variáveis `HTTPS_PROXY` só é usado abrindo pelos `.cmd`. |
| O certificado da rede não foi aceito | Atualize o Node e abra pelo `CONECTAR.cmd`, que usa os certificados do Windows. |
| Não deu para confirmar a publicação | Tente de novo. Se a página já tiver nascido, a ferramenta avisa e não duplica. |
| O texto mudou desde a revisão, e continua depois de recarregar | Os templates foram atualizados com a ferramenta aberta. Feche a janela preta e abra o `ABRIR.cmd` de novo. |
| A página do produto ainda não existe | Falta criar a árvore, na seção acima. |

## Situação

Testado de ponta a ponta num Confluence simulado e publicado de verdade num Confluence pessoal de teste. **Ainda não rodou no espaço SF.**

## Onde mexer

| O quê | Arquivo |
|---|---|
| Templates: seções e campos | `dados/templates.js` |
| Produtos, áreas e a pasta de destino | `dados/produtos.js` |
| O que a leitura da pasta reconhece | `contexto.js` |
| Título, validação e formato da página | `nucleo.js` |
| Fluxograma (imagem e arquivo do draw.io) | `fluxograma.js` |
| Conversa com o Confluence | `confluence.js`, `conectar.js`, `criar-arvore.js`, `acesso.js` (login lembrado) |
| Tela (React, Tailwind e shadcn/ui) | `tela/src/` |

Produto novo é uma linha em `dados/produtos.js`. Template e produto valem na hora, sem recompilar. Só a tela precisa: `npm --prefix tela install` e `npm run build`, que atualiza o `index.html`.

## Testar

    npm test                    # núcleo, leitura da pasta, Confluence simulado
    npm --prefix tela install   # uma vez
    npm run test:tela           # a tela num Chrome invisível; usa a área de transferência

## Token com escopos

Só se a empresa não permitir o token comum. A ferramenta reconhece o tipo sozinha.

| Escopo | Para quê |
|---|---|
| `read:space:confluence` | achar o espaço e conferir a permissão |
| `read:folder:confluence`, `read:hierarchical-content:confluence` | ler a pasta de destino |
| `read:page:confluence` | ver se a página já existe |
| `write:folder:confluence`, `write:page:confluence` | criar a árvore e as páginas |
| `write:confluence-content` | pôr as etiquetas; sem ele a página sai sem etiqueta |
| `write:confluence-file` | anexar o fluxograma; sem ele a página sai sem a imagem |
| `search:confluence` | listar o que você já publicou de outro computador |
| `read:confluence-user` | mostrar o seu nome e reconhecer as suas páginas; sem ele aparece o e-mail |
