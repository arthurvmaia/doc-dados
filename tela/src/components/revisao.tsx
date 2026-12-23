import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { N, secoesDe, type Campo, type Doc, type Leitura, type Linha, type Sugestao } from "@/lib/nucleo"
import { cn } from "@/lib/utils"

type Props = { d: Doc; l: Leitura; aoFechar: () => void; aoAplicar: (d: Doc, n: number) => void; aoOutra: () => void }
const CODIGO = new Set(["pipeline", "fluxo", "objetos", "fontes", "dicionario", "consulta", "link_codigo"])

/** Campos do template que a leitura consegue preencher, agrupados por etapa. "tem_carga" entra na conta para revelar os campos que dependem dele. */
export function propostas(d: Doc, l: Leitura) {
  const por = new Map(l.sugestoes.map((s) => [s.campo, s])), carga = por.get("tem_carga")
  const base: Doc = carga && !d.valores.tem_carga ? { ...d, valores: { ...d.valores, tem_carga: carga.valor } } : d
  return secoesDe(base).map((s) => ({ titulo: s.titulo, itens: s.campos.flatMap((c) => { const x = por.get(c.id); return x && JSON.stringify(d.valores[c.id]) !== JSON.stringify(x.valor) ? [{ c, s: x }] : [] }) })).filter((g) => g.itens.length)
}

function Valor({ c, v }: { c: Campo; v: string | Linha[] }) {
  const cls = CODIGO.has(c.id) ? "font-mono text-[13px]" : ""
  if (typeof v === "string") return <p className={cn("line-clamp-4 wrap-anywhere whitespace-pre-line", cls)}>{v}</p>
  return (
    <details className="group/d"><summary className="cursor-pointer select-none">{v.length} {v.length === 1 ? "linha" : "linhas"}</summary>
      <ul className={cn("mt-1 max-h-40 space-y-1 overflow-y-auto text-muted-foreground", cls)}>{v.map((l, i) => <li key={i} className="wrap-anywhere">{Object.values(l).filter(Boolean).join(" | ")}</li>)}</ul>
    </details>
  )
}

export function Revisao({ d, l, aoFechar, aoAplicar, aoOutra }: Props) {
  const grupos = propostas(d, l), todos = grupos.flatMap((g) => g.itens), cheio = (c: Campo) => !N.vazio(c, d.valores[c.id])
  // Vem marcado só o que é seguro: campo vazio e valor sem dúvida.
  const [marcados, setMarcados] = useState(() => new Set(todos.filter((x) => !cheio(x.c) && !x.s.conferir).map((x) => x.c.id)))
  const alterna = (id: string) => setMarcados((m) => { const n = new Set(m); if (!n.delete(id)) n.add(id); return n })
  const aplicar = () => {
    const usa: Sugestao[] = todos.filter((x) => marcados.has(x.c.id)).map((x) => x.s)
    aoAplicar({ ...d, valores: { ...d.valores, ...Object.fromEntries(usa.map((s) => [s.campo, s.valor])) }, origens: { ...d.origens, ...Object.fromEntries(usa.map((s) => [s.campo, s.origem])) } }, usa.length)
  }
  return (
    <Dialog open onOpenChange={(o) => !o && aoFechar()}>
      <DialogContent id="revisao" className="flex max-h-[85dvh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{todos.length ? "Encontrado na pasta" : "Nada novo nesta pasta"}</DialogTitle>
          <DialogDescription>{l.pasta}, {l.lidos} {l.lidos === 1 ? "arquivo lido" : "arquivos lidos"}{l.cortou ? " (a pasta é grande, o resto ficou de fora; escolha uma subpasta para ler tudo)" : ""}{l.falhas ? `, ${l.falhas} com defeito` : ""}. {todos.length ? "Marque o que quer usar. Nada foi enviado para fora do navegador." : "Não achei DAG, pipeline, SQL ou notebook com dados para este template."}</DialogDescription>
        </DialogHeader>
        <div className="-mx-4 min-h-0 flex-1 overflow-y-auto border-y px-4">
          {grupos.map((g) => (
            <section key={g.titulo} className="py-3">
              <h3 className="mb-1 text-xs font-medium text-muted-foreground">{g.titulo}</h3>
              {g.itens.map(({ c, s }) => (
                <div key={c.id} data-sugestao={c.id} className="grid grid-cols-[1rem_1fr] gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-0 sm:grid-cols-[1rem_10rem_1fr_11rem]">
                  <Checkbox id={"s-" + c.id} className="mt-0.5" checked={marcados.has(c.id)} onCheckedChange={() => alterna(c.id)} />
                  <label htmlFor={"s-" + c.id} className="font-medium">{c.rotulo}</label>
                  <div className="col-start-2 min-w-0 sm:col-start-auto"><Valor c={c} v={s.valor} />
                    {cheio(c) ? <p className="mt-1 text-xs text-muted-foreground">Substitui o que já está preenchido.</p> : s.conferir && <p className="mt-1 text-xs text-muted-foreground">Confira antes de usar.</p>}
                  </div>
                  <span title={s.origem} className="col-start-2 truncate text-xs text-muted-foreground sm:col-start-auto sm:text-right">{s.origem.split("/").pop()}</span>
                </div>
              ))}
            </section>
          ))}
        </div>
        <DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
          {todos.length ? <><Button id="marcar-tudo" variant="ghost" className="sm:mr-auto" onClick={() => setMarcados(marcados.size === todos.length ? new Set() : new Set(todos.map((x) => x.c.id)))}>{marcados.size === todos.length ? "Desmarcar tudo" : "Marcar tudo"}</Button><Button variant="outline" onClick={aoFechar}>Cancelar</Button><Button id="aplicar" disabled={!marcados.size} onClick={aplicar}>{marcados.size === 1 ? "Aplicar 1 campo" : `Aplicar ${marcados.size} campos`}</Button></>
            : <><Button variant="outline" onClick={aoFechar}>Fechar</Button><Button onClick={aoOutra}>Escolher outra pasta</Button></>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
