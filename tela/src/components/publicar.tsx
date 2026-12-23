import { CircleCheckIcon, ExternalLinkIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Previa } from "@/components/previa"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { emPng } from "@/lib/imagem"
import { chamar, type Conta } from "@/lib/conta"
import type { Publicada } from "@/lib/guarda"
import type { Doc, Saida } from "@/lib/nucleo"

export const abrirPagina = (link: string) => void window.open(link, "_blank", "noopener")
type Falha = { erro: string; link?: string; minha?: boolean }
type Props = { d: Doc; g: Saida; conta: Conta; aoFechar: () => void; aoEntrar: () => void; aoSessao: () => void; aoPublicar: (p: Publicada) => void; aoNova: () => void }

/* Revisar, aprovar e publicar. É a última parada antes de o time ver: a página inteira, o destino e em nome de quem sai. */
export function Publicar({ d, g, conta, aoFechar, aoEntrar, aoSessao, aoPublicar, aoNova }: Props) {
  // A aprovação vale para este texto e esta conta. Mudou um dos dois (outra aba, outro login), ela cai.
  const chave = JSON.stringify([conta.email, g.titulo, g.storage]), [aprovado, setAprovado] = useState<string | null>(null), aprovo = aprovado === chave
  const [indo, setIndo] = useState(false), [falha, setFalha] = useState<Falha | null>(null), [feita, setFeita] = useState<{ p: Publicada; aviso?: string } | null>(null)
  useEffect(() => { toast.dismiss() }, [])   // aviso antigo cobriria o botão de publicar
  useEffect(() => { if (conta.entrou) setFalha(null) }, [conta.entrou])
  const publicar = async () => {
    if (indo || !aprovo) return
    setIndo(true); setFalha(null)
    try {
      const r = await chamar("publicar", { produto: d.produto, tipo: d.tipo, valores: d.valores, imagem: g.fluxograma ? await emPng(g.fluxograma) : null, aprovado: { email: conta.email, titulo: g.titulo, storage: g.storage } }), j = r.j as { erro: string; link: string; por: string; aviso?: string; minha?: boolean }
      if (r.ok) { const p = { link: j.link, por: j.por, em: Date.now() }; aoPublicar(p); setFeita({ p, aviso: j.aviso }) }
      else { setFalha(j); if (r.status === 401 || r.status === 409) aoSessao() }
    } catch { setFalha({ erro: "A ferramenta parou de responder. Abra de novo pelo ABRIR.cmd e tente outra vez: se a página já tiver nascido, ela avisa e não duplica." }) }
    setIndo(false)
  }
  if (feita) return (
    <Dialog open onOpenChange={(a) => { if (!a) aoFechar() }}>
      <DialogContent id="publicada" className="gap-5 sm:max-w-md">
        <DialogHeader><CircleCheckIcon className="mb-1 size-8 text-primary" aria-hidden /><DialogTitle>Documentação publicada</DialogTitle><DialogDescription>{g.titulo}. Publicada em nome de {feita.p.por}.{feita.aviso ? " " + feita.aviso : ""}</DialogDescription></DialogHeader>
        <div className="flex flex-wrap gap-2"><Button onClick={() => abrirPagina(feita.p.link)}><ExternalLinkIcon data-icon="inline-start" />Abrir no Confluence</Button><Button variant="outline" onClick={() => { aoFechar(); aoNova() }}>Fazer outra</Button></div>
      </DialogContent>
    </Dialog>
  )
  return (
    <Dialog open onOpenChange={(a) => { if (!a && !indo) aoFechar() }}>
      <DialogContent id="revisar" className="flex h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="shrink-0 border-b px-4 py-4 pr-12 sm:px-6"><DialogTitle>Revise antes de publicar</DialogTitle><DialogDescription>É assim que a página vai aparecer para o time.</DialogDescription></DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto bg-muted/60" tabIndex={0} aria-label="Documentação para revisar"><Previa g={g} id="revisao-final" rotulo="Publicar em:" /></div>
        <div className="shrink-0 space-y-3 border-t px-4 py-4 sm:px-6">
          {falha && <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-destructive"><span>{falha.erro}</span>
            {falha.link && <Button variant="link" size="sm" className="h-auto p-0" onClick={() => abrirPagina(falha.link!)}>Ver a página</Button>}
            {falha.minha && falha.link && <Button variant="link" size="sm" className="h-auto p-0" onClick={() => { aoPublicar({ link: falha.link!, por: conta.nome ?? "", em: Date.now() }); aoFechar() }}>É esta, marcar como publicada</Button>}</div>}
          {aprovado !== null && !aprovo && !falha && <p role="status" className="text-sm text-destructive">O texto ou a conta mudou. Revise e aprove de novo.</p>}
          {/exemplo\.(atlassian\.net|com)/.test(g.storage) && <p className="text-sm text-destructive">Este texto parece ser o exemplo, com dados inventados. Confira antes de publicar.</p>}
          {conta.entrou && conta.aviso && !falha && <p className="text-sm text-destructive">{conta.aviso}</p>}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {conta.entrou ? <label className="flex items-start gap-2.5 text-sm"><Checkbox id="aprovo" className="mt-0.5" checked={aprovo} disabled={indo} onCheckedChange={(v) => setAprovado(v === true ? chave : null)} /><span>Revisei e aprovo esta documentação<span className="block text-muted-foreground">Será publicada em nome de {conta.nome}</span></span></label>
              : <p className="text-sm text-muted-foreground">Entre com a sua conta para publicar no seu nome.</p>}
            <div className="flex shrink-0 justify-end gap-2"><Button variant="outline" className="max-sm:h-10" disabled={indo} onClick={aoFechar}>Voltar e editar</Button>
              {conta.entrou ? <Button id="publicar" className="max-sm:h-10" disabled={!aprovo || indo} onClick={() => void publicar()}>{indo ? "Publicando…" : "Publicar"}</Button> : <Button id="entrar-publicar" className="max-sm:h-10" onClick={aoEntrar}>Entrar</Button>}</div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
