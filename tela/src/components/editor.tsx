import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ChevronsUpDownIcon, CopyIcon, DownloadIcon, EllipsisIcon, FolderOpenIcon, ExternalLinkIcon, PlusIcon } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { CampoDoc } from "@/components/campo"
import { EscolherProduto } from "@/components/escolher-produto"
import { BotaoConta } from "@/components/conta"
import { Previa } from "@/components/previa"
import { abrirPagina, Publicar } from "@/components/publicar"
import { Revisao } from "@/components/revisao"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FieldGroup } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MUDOU, abrirSalva, gravar, type Publicada, type Salva } from "@/lib/guarda"
import type { Conta } from "@/lib/conta"
import { N, secoesDe, temAlgo, type Doc, type Leitura, type Valor } from "@/lib/nucleo"
import { escolherPasta } from "@/lib/pasta"
import { cn } from "@/lib/utils"

type Props = { inicial: Salva; passo: number; irPasso: (n: number) => void; aoVoltar: () => void; aoNova: () => void; conta: Conta | null; aoEntrar: () => void; aoSair: (c: Conta) => void; aoSessao: () => void }

function TrocarProduto({ d, fixo, aoEscolher }: { d: Doc; fixo: boolean; aoEscolher: (id: string) => void }) {
  const [aberto, setAberto] = useState(false), nome = N.produto(d.produto)!.nome
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger render={<Button id="produto" variant="outline" disabled={fixo} className="w-full justify-between border-input font-normal" aria-label={"Produto: " + nome} />}>
        <span className="truncate">{nome}</span><ChevronsUpDownIcon className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0"><EscolherProduto aoEscolher={(id) => { aoEscolher(id); setAberto(false) }} /></PopoverContent>
    </Popover>
  )
}

export function Editor({ inicial, passo, irPasso, aoVoltar, aoNova, conta, aoEntrar, aoSair, aoSessao }: Props) {
  const [d, setD] = useState<Doc>(inicial.doc)
  const [salvo, setSalvo] = useState(true)
  const [tocados, setTocados] = useState<Set<string>>(new Set())
  const [visao, setVisao] = useState("form")
  const [revisando, setRevisando] = useState(false)
  const [pub, setPub] = useState(inicial.publicada), pubRef = useRef(inicial.publicada)   // publicada: a página do Confluence passa a valer, e aqui só se lê
  const [lendo, setLendo] = useState(false)
  const [leitura, setLeitura] = useState<Leitura | null>(null)
  const foco = useRef<string | null>(null), rolagem = useRef<HTMLDivElement>(null), primeira = useRef(inicial.doc), gravou = useRef(inicial.em > 0)

  // Só grava depois da primeira mudança: abrir e voltar não cria nem mexe em nada.
  useEffect(() => { if (d !== primeira.current && (temAlgo(d) || gravou.current)) { gravou.current = true; setSalvo(gravar({ id: inicial.id, em: Date.now(), doc: d, publicada: pubRef.current })) } }, [d, inicial.id])
  // A mesma doc aberta em outra aba: acompanha o que foi escrito lá, em vez de gravar por cima.
  useEffect(() => {
    const puxar = () => { const s = abrirSalva(inicial.id); if (s) { primeira.current = s.doc; setD(s.doc); pubRef.current = s.publicada; setPub(s.publicada) } }
    const f = (e: StorageEvent) => { if (e.key !== "doc-dados:" + inicial.id) return; if (e.newValue === null) { aoVoltar(); toast.info("Esta documentação foi apagada em outra aba"); return } puxar() }
    // Publicou, mas a pessoa saiu e voltou para a doc durante o envio: esta tela precisa saber.
    const m = (e: Event) => { if ((e as CustomEvent).detail === inicial.id) puxar() }
    addEventListener(MUDOU, m)
    addEventListener("storage", f); return () => { removeEventListener("storage", f); removeEventListener(MUDOU, m) }
  }, [inicial.id, aoVoltar])
  useEffect(() => () => { toast.dismiss("desfazer") }, []) // o "Desfazer" só vale para a doc aberta
  const quem = pub?.por || conta?.nome || undefined   // responsável: quem publicou ou quem está com a conta aberta
  const g = useMemo(() => N.gerar(d, quem), [d, quem]), secoes = useMemo(() => secoesDe(d), [d]), atual = Math.max(0, Math.min(passo, secoes.length - 1))
  useEffect(() => { document.querySelectorAll("[data-rola]").forEach((x) => x.scrollTo(0, 0)) }, [atual, d.tipo])
  useEffect(() => {
    if (!foco.current) return
    const alvo = document.querySelector<HTMLElement>(`[data-campo="${foco.current}"] :is(input,select,textarea)`)
    if (alvo) { alvo.focus(); foco.current = null }
  })

  const erroDe = (id: string) => g.erros.find((e) => e.campo === id)?.msg
  const faltam = secoes.map((s) => s.campos.filter((c) => erroDe(c.id)).length)
  const situacao = pub ? "Publicada" : g.erros.length ? (g.erros.length === 1 ? "Falta 1 item" : `Faltam ${g.erros.length} itens`) : "Pronta para publicar"
  const tocar = (ids: string[]) => setTocados((t) => new Set([...t, ...ids]))
  const ir = (i: number) => { tocar(secoes[atual].campos.map((c) => c.id)); irPasso(i) }
  const mudar = (id: string, v: Valor) => setD((x) => { const { [id]: _, ...origens } = x.origens ?? {}; return { ...x, valores: { ...x.valores, [id]: v }, origens } })
  const trocarTipo = (tipo: string) => { setD((x) => ({ ...x, tipo, escolhido: true })); setTocados(new Set()); irPasso(0) }
  const trocarProduto = (id: string) => {
    const tipos = N.produto(id)!.tipos
    // O template acompanha o produto, a menos que a pessoa já tenha escolhido um ou começado a preencher.
    setD((x) => (tipos.includes(x.tipo) && (x.escolhido || temAlgo(x)) ? { ...x, produto: id } : { ...x, produto: id, tipo: tipos[0], escolhido: false }))
  }

  const anexar = async () => {
    try { const l = await escolherPasta(() => setLendo(true)); if (l) setLeitura(l) }
    catch { toast.error("Não consegui ler a pasta", { description: "Confira se ela ainda existe e tente de novo." }) }
    setLendo(false)
  }
  const aplicar = (novo: Doc, n: number) => {
    const antes = d, mudou = Object.keys(novo.valores).filter((k) => novo.valores[k] !== antes.valores[k])
    // Desfaz só o que veio da pasta e ainda não foi editado depois.
    const desfazer = () => setD((x) => { const valores = { ...x.valores }, origens = { ...x.origens }; for (const k of mudou) if (JSON.stringify(x.valores[k]) === JSON.stringify(novo.valores[k])) { if (antes.valores[k] === undefined) delete valores[k]; else valores[k] = antes.valores[k]; if (antes.origens?.[k]) origens[k] = antes.origens[k]; else delete origens[k] } return { ...x, valores, origens } })
    setD(novo); setLeitura(null)
    toast.success(n === 1 ? "1 campo preenchido" : `${n} campos preenchidos`, { id: "desfazer", duration: 10000, description: "Revise em cada etapa.", action: { label: "Desfazer", onClick: desfazer } })
  }

  const pronta = () => {
    if (!g.erros.length) return true
    tocar(g.erros.map((e) => e.campo))
    const alvo = g.erros[0].campo, i = secoes.findIndex((s) => s.campos.some((c) => c.id === alvo))
    foco.current = alvo; setVisao("form"); if (i >= 0 && i !== atual) irPasso(i)
    toast.error(situacao + " para ficar pronta", { description: g.erros[0].msg })
    return false
  }
  const copiar = async () => {
    if (!pronta()) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([g.html], { type: "text/html" }), "text/plain": new Blob([g.markdown], { type: "text/plain" }) })])
      toast.success("Documentação copiada", { duration: 12000, description: `No Confluence, abra "${g.caminho[2]}", crie uma página e cole com Ctrl+V.`, action: { label: "Copiar título", onClick: () => void navigator.clipboard.writeText(g.titulo) } })
    } catch { toast.error("O navegador não deixou copiar", { description: "Use a opção Baixar .md." }) }
  }
  const baixar = () => {
    if (!pronta()) return
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([`# ${g.titulo}\n\n${g.markdown}`], { type: "text/markdown" }))
    a.download = g.titulo.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ") + ".md"
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  const marcar = (p: Publicada) => { pubRef.current = p; setPub(p); gravou.current = true; setSalvo(gravar({ id: inicial.id, em: Date.now(), doc: d, publicada: p })); dispatchEvent(new CustomEvent(MUDOU, { detail: inicial.id })) }

  return (
    <div className="flex h-dvh flex-col">
      {revisando && conta && <Publicar d={d} g={g} conta={conta} aoFechar={() => setRevisando(false)} aoEntrar={aoEntrar} aoSessao={aoSessao} aoPublicar={marcar} aoNova={aoNova} />}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
        <img src="marca/compass-uol.png" alt="Compass UOL" className="hidden h-6 w-auto sm:block" />
        <span className="ml-1 hidden border-l pl-3 text-sm font-medium xl:block">Time de Dados</span>
        <Button id="voltar" variant="ghost" className="max-sm:size-11 sm:ml-2" aria-label="Voltar para Documentações" onClick={aoVoltar}><ArrowLeftIcon /><span className="hidden sm:inline">Documentações</span></Button>
        <div className="ml-auto flex items-center gap-2">
          <span id="salvo" className={cn("text-xs", salvo ? "text-muted-foreground" : "font-medium text-destructive")}>{salvo ? "Salvo" : "Não foi possível salvar"}</span>
          <span id="situacao" role="status" className="hidden border-l pl-2 text-sm text-muted-foreground lg:block">{situacao}</span>
          <Button id="nova" variant="outline" className="ml-1 hidden lg:inline-flex" onClick={aoNova}><PlusIcon data-icon="inline-start" />Nova</Button>
          <BotaoConta conta={conta} aoEntrar={aoEntrar} aoSair={aoSair} />
          {pub ? <Button id="abrir-pagina" className="max-sm:h-10" onClick={() => abrirPagina(pub.link)}><ExternalLinkIcon data-icon="inline-start" /><span>Abrir<span className="hidden sm:inline"> no Confluence</span></span></Button>
            : conta ? <Button id="revisar-publicar" className="max-sm:h-10" onClick={() => { if (pronta()) setRevisando(true) }}>Revisar<span className="-ml-1 hidden sm:inline"> e publicar</span></Button>
            : <Button id="copiar" className="max-sm:h-10" onClick={copiar}><CopyIcon data-icon="inline-start" />Copiar</Button>}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button id="mais" variant="outline" size="icon" className="max-sm:size-10" aria-label="Mais ações" />}><EllipsisIcon /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {(conta || pub) && <DropdownMenuItem onClick={() => void copiar()}><CopyIcon />Copiar formatado</DropdownMenuItem>}
              <DropdownMenuItem onClick={baixar}><DownloadIcon />Baixar .md</DropdownMenuItem>
              <DropdownMenuSeparator className="lg:hidden" />
              <DropdownMenuItem className="lg:hidden" onClick={aoNova}><PlusIcon />Nova documentação</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="shrink-0 border-b px-4 py-2 xl:hidden">
        <Tabs value={visao} onValueChange={(v) => setVisao(String(v))}><TabsList className="w-full sm:w-64"><TabsTrigger value="form">Preencher</TabsTrigger><TabsTrigger value="previa">Prévia</TabsTrigger></TabsList></Tabs>
      </div>

      <div className="flex min-h-0 flex-1">
        <main data-rola className={cn("min-h-0 min-w-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden xl:flex", visao === "form" ? "flex" : "hidden")}>
          <aside className="contents lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:border-r lg:p-4">
            <div className="grid shrink-0 grid-cols-2 gap-3 p-4 pb-1 lg:grid-cols-1 lg:gap-4 lg:p-0">
              <div className="min-w-0 space-y-1.5"><span className="text-xs font-medium text-muted-foreground">Produto</span><TrocarProduto d={d} fixo={!!pub} aoEscolher={trocarProduto} /></div>
              <div className="min-w-0 space-y-1.5"><label htmlFor="tipo" className="text-xs font-medium text-muted-foreground">Template</label>
                <NativeSelect id="tipo" className="w-full" disabled={!!pub} value={d.tipo} onChange={(e) => trocarTipo(e.target.value)}>
                  {N.produto(d.produto)!.tipos.map((t) => <NativeSelectOption key={t} value={t}>{N.T.tipos[t].nome}</NativeSelectOption>)}
                </NativeSelect>
              </div>
            </div>
            <div className="sticky top-0 z-10 shrink-0 bg-background px-4 py-2 lg:hidden">
              <NativeSelect id="etapa" className="w-full" aria-label="Etapa" value={atual} onChange={(e) => ir(+e.target.value)}>
                {secoes.map((s, i) => <NativeSelectOption key={s.titulo} value={i}>{`${i + 1} de ${secoes.length}. ${s.titulo}${faltam[i] ? ` (faltam ${faltam[i]})` : ""}`}</NativeSelectOption>)}
              </NativeSelect>
            </div>
            <nav aria-label="Etapas" className="-mx-2 hidden flex-col gap-0.5 lg:flex">
              {secoes.map((s, i) => {
                const algum = s.campos.some((c) => !N.vazio(c, d.valores[c.id]))
                return (
                  <button key={s.titulo} type="button" aria-current={i === atual ? "step" : undefined} onClick={() => ir(i)}
                    className={cn("flex h-9 items-center gap-2 rounded-lg px-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", i === atual && "bg-accent font-medium text-accent-foreground hover:bg-accent")}>
                    <span className="flex-1 truncate">{s.titulo}</span>
                    {faltam[i] ? <span className="text-xs font-normal text-muted-foreground tabular-nums" aria-label={`${faltam[i]} pendentes`}>{faltam[i]}</span>
                      : algum ? <CheckIcon className="size-3.5 text-muted-foreground" aria-label="Completa" /> : <span className="text-xs font-normal text-muted-foreground">opcional</span>}
                  </button>
                )
              })}
            </nav>
            {atual > 0 && !pub && <Button id="anexar-lado" variant="ghost" size="sm" className="-mx-2 hidden justify-start px-2 text-muted-foreground lg:flex" disabled={lendo} onClick={anexar}><FolderOpenIcon data-icon="inline-start" />{lendo ? "Lendo arquivos…" : "Preencher com uma pasta"}</Button>}
          </aside>
          <div ref={rolagem} data-rola className="flex-1 lg:min-h-0 lg:overflow-y-auto">
            <form className="mx-auto max-w-xl p-4 lg:p-8" onSubmit={(e) => e.preventDefault()}>
              <h1 className="text-xl font-semibold tracking-tight">{secoes[atual].titulo}</h1>
              {atual === 0 && <>
                <p className="mt-1 text-sm text-muted-foreground">{N.T.tipos[d.tipo].nome}: {N.T.tipos[d.tipo].quando.replace(/^./, (x) => x.toLowerCase())}</p>
                {!pub && <div className="mt-5 hidden items-center justify-between gap-4 rounded-lg border p-4 sm:flex">
                  <div><p className="text-sm font-medium">Preencher com a pasta da demanda</p><p className="text-sm text-muted-foreground">Opcional. Lê o código e sugere os campos. Nada sai do navegador.</p></div>
                  <Button id="anexar" type="button" variant="outline" disabled={lendo} onClick={anexar}><FolderOpenIcon data-icon="inline-start" />{lendo ? "Lendo arquivos…" : "Escolher pasta"}</Button>
                </div>}
              </>}
              {pub && <p id="aviso-publicada" className="mt-5 rounded-lg bg-accent p-4 text-sm text-accent-foreground">Publicada em nome de {pub.por}. Daqui em diante, as mudanças são feitas na página do Confluence.</p>}
              <fieldset disabled={!!pub} className="min-w-0"><FieldGroup key={d.tipo + atual} className="mt-6">
                {secoes[atual].campos.map((c) => <CampoDoc key={c.id} campo={c} valor={d.valores[c.id]} origem={d.origens?.[c.id]} erro={tocados.has(c.id) ? erroDe(c.id) : undefined} aoMudar={(v) => mudar(c.id, v)} aoSair={() => tocar([c.id])} />)}
              </FieldGroup></fieldset>
              <div className="mt-10 flex justify-between gap-3 border-t pt-5">
                <Button id="anterior" type="button" variant="ghost" className="disabled:invisible" disabled={!atual} onClick={() => ir(atual - 1)}><ArrowLeftIcon data-icon="inline-start" /><span className="max-[359px]:sr-only">Anterior</span></Button>
                {atual < secoes.length - 1 ? <Button id="proxima" type="button" variant="outline" onClick={() => ir(atual + 1)}>{secoes[atual + 1].titulo}<ArrowRightIcon data-icon="inline-end" /></Button>
                  : <Button id="concluir" type="button" variant="outline" onClick={() => { if (pub) setVisao("previa"); else if (pronta()) { if (conta) setRevisando(true); else setVisao("previa") } }} className={cn((pub || !conta) && "xl:hidden")}>{pub || !conta ? "Ver a prévia" : "Revisar e publicar"}</Button>}
              </div>
            </form>
          </div>
        </main>
        <section data-rola-previa aria-label="Prévia da documentação" className={cn("min-w-0 flex-1 overflow-y-auto bg-muted/60 xl:block xl:w-[44%] xl:max-w-3xl xl:flex-none xl:border-l", visao === "previa" ? "block" : "hidden")}><Previa g={g} /></section>
      </div>
      {leitura && <Revisao d={d} l={leitura} aoFechar={() => setLeitura(null)} aoAplicar={aplicar} aoOutra={() => { setLeitura(null); void anexar() }} />}
    </div>
  )
}
