import { FileCodeIcon, PlusIcon, XIcon } from "lucide-react"
import { Fragment, type ClipboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import type { Campo, Coluna, Linha, Valor } from "@/lib/nucleo"
import { cn } from "@/lib/utils"

type Props = { campo: Campo; valor: Valor; erro?: string; origem?: string; aoMudar: (v: Valor) => void; aoSair: () => void }

const vazia = (c: Campo): Linha => Object.fromEntries(c.colunas!.map((k) => [k.id, k.opcoes?.[0] ?? ""]))
const linhasDe = (c: Campo, v: Valor): Linha[] =>
  Array.isArray(v) && v.length ? v : (c.padrao ?? [{}]).map((l) => ({ ...vazia(c), ...l }))

function Tabela({ campo, valor, aoMudar }: Props) {
  const cols = campo.colunas!, ls = linhasDe(campo, valor)
  const muda = (i: number, k: string, x: string) => aoMudar(ls.map((l, a) => (a === i ? { ...l, [k]: x } : l)))
  const remove = (i: number) => aoMudar(ls.length > 1 ? ls.filter((_, a) => a !== i) : [vazia(campo)])

  // Colar do Excel ou do BigQuery: distribui a partir da célula em foco.
  const colar = (e: ClipboardEvent, i: number, j: number) => {
    const t = e.clipboardData.getData("text")
    if (!/[\t\n]/.test(t.trim())) return
    e.preventDefault()
    const novo = ls.map((l) => ({ ...l }))
    t.replace(/\r?\n$/, "").split(/\r?\n/).forEach((r, a) => {
      const l = (novo[i + a] ??= vazia(campo))
      r.split("\t").forEach((bruto, b) => {
        const k = cols[j + b]
        if (!k) return
        const x = bruto.trim()
        l[k.id] = k.opcoes ? (k.opcoes.find((o) => o.toLowerCase() === x.toLowerCase()) ?? k.opcoes[0]) : x
      })
    })
    aoMudar(novo)
  }
  const celula = (l: Linha, i: number, k: Coluna, j: number) => {
    const p = { "aria-label": `${k.rotulo}, linha ${i + 1}`, "data-coluna": k.id, value: l[k.id] ?? "" }
    return k.opcoes ? (
      <NativeSelect {...p} className="w-full" onChange={(e) => muda(i, k.id, e.target.value)}>
        {k.opcoes.map((o) => <NativeSelectOption key={o} value={o}>{o || "Selecione"}</NativeSelectOption>)}
      </NativeSelect>
    ) : k.bloco ? (
      <Textarea {...p} rows={5} spellCheck={false} className="max-h-80 font-mono text-[13px]" onChange={(e) => muda(i, k.id, e.target.value)} />
    ) : campo.cartoes ? (
      <Textarea {...p} rows={1} className={cn("min-h-8 py-1.5", k.codigo && "font-mono text-[13px]")} onChange={(e) => muda(i, k.id, e.target.value.replace(/\n/g, " "))} onPaste={(e) => colar(e, i, j)} />
    ) : (
      <Input {...p} className={cn(k.codigo && "font-mono text-[13px]")} onChange={(e) => muda(i, k.id, e.target.value)} onPaste={(e) => colar(e, i, j)} />
    )
  }
  const tirar = (i: number) => (
    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remover linha ${i + 1}`} onClick={() => remove(i)}><XIcon /></Button>
  )

  return (
    <div className="flex flex-col items-start gap-2">
      {campo.cartoes ? (
        <div className="w-full divide-y border-y">
          {ls.map((l, i) => (
            <div key={i} data-linha className="flex items-start gap-1 py-4">
              <div className="grid flex-1 grid-cols-1 gap-x-3 gap-y-2 sm:grid-cols-[7.5rem_1fr] sm:items-center">
                {cols.map((k, j) => <Fragment key={k.id}><span className="text-sm text-muted-foreground">{k.rotulo}</span><div className={cn("min-w-0", k.opcoes && "max-w-52")}>{celula(l, i, k, j)}</div></Fragment>)}
              </div>
              {tirar(i)}
            </div>
          ))}
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[620px] text-sm">
            <thead><tr className="border-b bg-muted/50 text-left">
              {cols.map((k) => <th key={k.id} scope="col" className="px-2 py-2 text-xs font-medium text-muted-foreground">{k.rotulo}</th>)}
              <th className="w-9"><span className="sr-only">Remover</span></th>
            </tr></thead>
            <tbody>{ls.map((l, i) => (
              <tr key={i} data-linha className="border-b last:border-0">
                {cols.map((k, j) => <td key={k.id} className="p-1.5">{celula(l, i, k, j)}</td>)}
                <td>{tirar(i)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Button type="button" variant="outline" size="sm" onClick={() => aoMudar([...ls, vazia(campo)])}><PlusIcon data-icon="inline-start" />Adicionar linha</Button>
    </div>
  )
}

export function CampoDoc(props: Props) {
  const { campo: c, valor, erro, origem, aoMudar, aoSair } = props
  const id = "c-" + c.id, txt = typeof valor === "string" ? valor : ""
  const p = {
    id, value: txt, "aria-invalid": !!erro, "aria-required": !!c.obrigatorio,
    "aria-describedby": [c.ajuda && id + "-ajuda", erro && id + "-erro"].filter(Boolean).join(" ") || undefined,
    onChange: (e: { target: { value: string } }) => aoMudar(e.target.value),
  }
  const rotulo = <>{c.rotulo}{!c.obrigatorio && <span className="font-normal text-muted-foreground">opcional</span>}</>
  return (
    <Field data-campo={c.id} data-invalid={!!erro} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) aoSair() }}>
      {c.tipo === "tabela" ? <FieldTitle className="w-full flex-wrap gap-y-0">{rotulo}</FieldTitle> : <FieldLabel htmlFor={id} className="flex-wrap gap-y-0">{rotulo}</FieldLabel>}
      {c.ajuda && <FieldDescription id={id + "-ajuda"} className="-mt-1.5">{c.ajuda}</FieldDescription>}
      {c.tipo === "tabela" ? <Tabela {...props} />
        : c.tipo === "escolha" ? (
          <NativeSelect {...p} className="w-full">
            <NativeSelectOption value="">Selecione</NativeSelectOption>
            {c.opcoes!.map((o) => <NativeSelectOption key={o} value={o}>{o}</NativeSelectOption>)}
          </NativeSelect>)
        : ["longo", "lista", "passos", "bloco"].includes(c.tipo) ? <Textarea {...p} className={cn("min-h-24", c.alto && "min-h-56", c.tipo === "bloco" && "min-h-40 font-mono text-[13px]")} spellCheck={c.tipo !== "bloco"} />
        : <Input {...p} type={c.tipo === "data" ? "date" : c.tipo === "link" ? "url" : "text"} className={cn(c.tipo === "codigo" && "font-mono text-[13px]", c.tipo === "data" && "w-44")} />}
      {origem && !erro && <p data-origem title={origem} className="-mt-1 flex items-center gap-1 text-xs text-muted-foreground"><FileCodeIcon className="size-3 shrink-0" /><span className="truncate">{origem.startsWith("o ") ? "D" : "De "}{origem}</span></p>}
      {erro && <FieldError id={id + "-erro"}>{erro.replace(c.rotulo + ": ", "").replace(/^./, (x) => x.toUpperCase())}</FieldError>}
    </Field>
  )
}
