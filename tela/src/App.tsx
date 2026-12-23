import { useCallback, useEffect, useLayoutEffect, useState } from "react"
import { BotaoConta, Entrada, Entrar } from "@/components/conta"
import { Editor } from "@/components/editor"
import { EscolherProduto } from "@/components/escolher-produto"
import { Inicio } from "@/components/inicio"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Toaster } from "@/components/ui/sonner"
import { useConta, useMinhas, type Conta } from "@/lib/conta"
import { abrirSalva, apagar, gravar, listar, novoId, usarConta, type Salva } from "@/lib/guarda"
import { EXEMPLOS, N, type Doc } from "@/lib/nucleo"
import { cn } from "@/lib/utils"

// Endereços: #/ (lista) e #/doc/<id>/<etapa>. O voltar e o avançar do navegador funcionam em todas as telas.
const rota = () => { const m = location.hash.match(/^#\/doc\/([\w-]+)(?:\/(\d+))?/); return m ? { id: m[1], passo: m[2] ? +m[2] - 1 : 0 } : null }
const ir = (h: string) => { location.hash = h }

export default function App() {
  const [r, setR] = useState(rota)
  const [salvas, setSalvas] = useState<Salva[]>(listar)
  const [novas, setNovas] = useState<Record<string, Doc>>({})
  const [escolhendo, setEscolhendo] = useState(false)
  const { conta, setConta, ver, vendo } = useConta(), [entrando, setEntrando] = useState(false), [venceu, setVenceu] = useState(false)
  const email = conta?.entrou ? conta.email : null, minhas = useMinhas(email, r === null)
  const botaoConta = { conta, aoEntrar: () => setEntrando(true), aoSair: (c: Conta) => { setVenceu(false); setNovas({}); ir("#/"); setConta(c) } }
  useLayoutEffect(() => { usarConta(email); setSalvas(listar()) }, [email])

  useEffect(() => {
    const f = () => { setR(rota()); setSalvas(listar()); setEscolhendo(false) }
    // Outra aba gravou ou apagou: atualiza a lista sem fechar o que está aberto aqui.
    const g = (e: StorageEvent) => { setSalvas(listar()); if (e.key && e.newValue === null) setNovas(({ [e.key!.slice("doc-dados:".length)]: _, ...n }) => n) }
    addEventListener("hashchange", f); addEventListener("storage", g)
    return () => { removeEventListener("hashchange", f); removeEventListener("storage", g) }
  }, [])
  const comecar = useCallback((doc: Doc) => { const id = novoId(); setNovas((n) => ({ ...n, [id]: doc })); setEscolhendo(false); ir(`#/doc/${id}/1`) }, [])
  const voltar = useCallback(() => ir("#/"), [])
  const porProduto = (id: string) => comecar({ produto: id, tipo: N.produto(id)!.tipos[0], valores: {} })

  const aberta: Salva | null = r ? (abrirSalva(r.id) ?? (novas[r.id] ? { id: r.id, em: 0, doc: novas[r.id] } : null)) : null
  useEffect(() => { if (r && !aberta) location.replace("#/") }, [r, aberta])

  // Acesso vencido no meio da escrita não tira a pessoa da documentação aberta. Fora isso, sem conta não há tela.
  const fora = !!conta && !conta.entrou && !(venceu && r && aberta)
  const entrou = (c: Conta) => { setConta(c); setEntrando(false); setVenceu(false) }

  return (
    <>
      {/* Logo da Vivo, enorme e quase apagado. Mais fraco onde se escreve. */}
      <div id="fundo" aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 bg-no-repeat max-sm:bg-size-[auto_60%] sm:bg-size-[115%_auto]", r && aberta ? "opacity-[.035]" : "opacity-[.06]")} style={{ backgroundImage: "url(marca/vivo-fundo.png)", backgroundPosition: "40% 75%" }} />
      {vendo ? null : fora ? <Entrada conta={conta} aoEntrar={entrou} /> : r && aberta ? <Editor key={r.id} inicial={aberta} passo={r.passo} irPasso={(n) => ir(`#/doc/${r.id}/${n + 1}`)} aoVoltar={voltar} aoNova={() => setEscolhendo(true)} {...botaoConta} aoSessao={() => { setVenceu(true); void ver() }} /> : (
        <div className="flex h-dvh flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
            <img src="marca/compass-uol.png" alt="Compass UOL" className="h-6 w-auto" />
            <span className="hidden border-l pl-3 text-sm font-medium min-[430px]:block">Documentação do Time de Dados</span>
            <div className="ml-auto"><BotaoConta {...botaoConta} /></div>
          </header>
          <Inicio salvas={salvas} minhas={minhas} aoNova={() => setEscolhendo(true)} aoEscolher={porProduto} aoAbrir={(id) => ir(`#/doc/${id}/1`)} aoExemplo={(k) => comecar(structuredClone(EXEMPLOS[k]))}
            aoDuplicar={(s) => { gravar({ id: novoId(), em: Date.now(), doc: { ...s.doc, valores: { ...s.doc.valores, assunto: `${s.doc.valores.assunto ?? ""} (cópia)`.trim() } } }); setSalvas(listar()) }}
            aoApagar={(id) => { apagar(id); setSalvas(listar()) }} />
        </div>
      )}
      <Dialog open={escolhendo && !fora} onOpenChange={setEscolhendo}>
        <DialogContent className="gap-3 sm:max-w-lg">
          <DialogHeader><DialogTitle>De qual produto é a documentação?</DialogTitle><DialogDescription>{r ? "A documentação aberta continua salva." : "O produto define o template e o lugar da página no Confluence."}</DialogDescription></DialogHeader>
          <EscolherProduto className="rounded-lg border" aoEscolher={porProduto} />
        </DialogContent>
      </Dialog>
      <Entrar aberto={entrando && !fora} conta={conta} aoFechar={() => setEntrando(false)} aoEntrar={entrou} />
      <Toaster containerAriaLabel="Avisos" position="bottom-right" style={{ fontFamily: "inherit" }} />
    </>
  )
}
