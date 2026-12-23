export type Coluna = { id: string; rotulo: string; opcoes?: string[]; bloco?: boolean; codigo?: boolean; status?: boolean }
export type Campo = {
  id: string; rotulo: string; obrigatorio?: boolean; ajuda?: string; opcoes?: string[]; colunas?: Coluna[]
  tipo: "texto" | "longo" | "lista" | "passos" | "escolha" | "data" | "link" | "local" | "codigo" | "bloco" | "tabela"
  alto?: boolean
  padrao?: Linha[]; cartoes?: boolean; mostraSe?: { campo: string; valor: string }
}
export type Linha = Record<string, string>
export type Valor = string | Linha[] | undefined
export type Doc = { produto: string; tipo: string; valores: Record<string, Valor>; escolhido?: boolean; origens?: Record<string, string> }
export type Sugestao = { campo: string; valor: string | Linha[]; origem: string; conferir: boolean }
export type Leitura = { pasta: string; lidos: number; falhas: number; cortou?: boolean; produto: string | null; tipo: string | null; sugestoes: Sugestao[] }
export type Erro = { campo: string; msg: string }
export type Produto = { id: string; nome: string; area: string; tipos: string[] }
export type Saida = { erros: Erro[]; titulo: string; caminho: string[]; html: string; storage: string; markdown: string; fluxograma: { svg: string; largura: number; altura: number } | null }
type Secao = { titulo: string; campos: Campo[] }

type Nucleo = {
  gerar(d: Doc, quem?: string): Saida
  historia(x: unknown): { codigo: string; link: string } | null
  ativo(c: Campo, v: Doc["valores"]): boolean
  vazio(c: Campo, v: Valor): boolean
  produto(id: string): Produto | undefined
  T: { cabecalho: Campo[]; tipos: Record<string, { nome: string; quando: string; secoes: Secao[] }> }
  P: { areas: { id: string; nome: string }[]; produtos: Produto[] }
}
type Contexto = { interessa(caminho: string, tamanho?: number): boolean; entraNaPasta(nome: string): boolean; ler(pasta: string, arquivos: { caminho: string; texto: string }[]): Leitura }
declare global { interface Window { NUCLEO: Nucleo; CONTEXTO: Contexto; EXEMPLOS: Record<string, Doc> } }

export const N = window.NUCLEO
export const EXEMPLOS = window.EXEMPLOS
export const C = window.CONTEXTO

export const secoesDe = (d: Doc): Secao[] =>
  [{ titulo: "Identificação", campos: N.T.cabecalho }, ...N.T.tipos[d.tipo].secoes]
    .map((s) => ({ ...s, campos: s.campos.filter((c) => N.ativo(c, d.valores)) }))
    .filter((s) => s.campos.length)

export const temAlgo = (d: Doc) => Object.values(d.valores).some((v) => (typeof v === "string" ? v.trim() : v?.some((l) => Object.values(l).some(Boolean))))
