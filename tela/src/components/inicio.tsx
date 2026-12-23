import { EllipsisIcon, ExternalLinkIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { abrirPagina } from "@/components/publicar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Remota } from "@/lib/conta"
import { quando, type Salva } from "@/lib/guarda"
import { EXEMPLOS, N } from "@/lib/nucleo"
import { cn } from "@/lib/utils"

type Props = { salvas: Salva[]; minhas: Remota[] | null | undefined; aoNova: () => void; aoEscolher: (id: string) => void; aoAbrir: (id: string) => void; aoDuplicar: (s: Salva) => void; aoApagar: (id: string) => void; aoExemplo: (k: string) => void }

const Time = () => <p id="time" className="mb-2 text-sm font-medium text-primary">Ferramenta do time de dados</p>

function Exemplos({ aoExemplo }: { aoExemplo: Props["aoExemplo"] }) {
  return (
    <p className="mt-8 text-sm text-muted-foreground">Ver um exemplo preenchido:
      {Object.keys(EXEMPLOS).map((k) => <Button key={k} variant="link" size="sm" className="px-2" onClick={() => aoExemplo(k)}>{k}</Button>)}
    </p>
  )
}

const pagina = (link: string) => link.match(/\/pages\/(\d+)|pageId=(\d+)/)?.slice(1).find(Boolean)
const COLUNAS = "grid-cols-[1fr_2.75rem] md:grid-cols-[1fr_9rem_7.5rem_5.5rem_6.5rem_7rem]"

/* Sempre à vista na linha da publicada: abrir a página não pode depender do menu. */
const Abrir = ({ link, titulo }: { link: string; titulo: string }) => (
  <Button data-abrir variant="outline" size="sm" className="relative z-10 col-start-1 mt-2 h-10 justify-self-start md:col-start-auto md:mt-0 md:h-8" aria-label={`Abrir ${titulo} no Confluence`} onClick={() => abrirPagina(link)}>Abrir<ExternalLinkIcon data-icon="inline-end" /></Button>
)

/* Publicada em outro computador ou navegador: aqui só o link para a página. */
function NoConfluence({ x }: { x: Remota }) {
  const p = x.titulo.split(" | "), [tipo, produto, titulo] = p.length > 2 ? [p[0], p[1], p.slice(2).join(" | ")] : ["", "", x.titulo]
  return (
    <li data-remota className={cn("group relative grid items-center gap-x-4 py-3 hover:bg-muted/50 md:min-h-14 md:py-0", COLUNAS)}>
      <a href={x.link} target="_blank" rel="noopener" className="line-clamp-2 font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50 md:line-clamp-1">{titulo}</a>
      <span className="col-start-1 truncate text-sm text-muted-foreground md:col-start-auto">{produto}<span className="md:hidden"> · {tipo}</span></span>
      <span className="hidden truncate text-sm text-muted-foreground md:block">{tipo}</span>
      <span className="col-start-1 text-sm font-medium text-primary md:col-start-auto">Publicada{x.em > 0 && <span className="font-normal text-muted-foreground md:hidden"> · {quando(x.em)}</span>}</span>
      <span className="hidden text-sm text-muted-foreground tabular-nums md:block">{x.em > 0 && quando(x.em)}</span>
      <Abrir link={x.link} titulo={titulo} />
    </li>
  )
}

export function Inicio({ salvas, minhas, aoNova, aoEscolher, aoAbrir, aoDuplicar, aoApagar, aoExemplo }: Props) {
  const [apaga, setApaga] = useState<Salva | null>(null)

  const aqui = new Set(salvas.map((s) => s.publicada && pagina(s.publicada.link)).filter(Boolean)), remotas = (minhas ?? []).filter((x) => !aqui.has(x.id))

  if (!salvas.length && minhas === undefined) return <main className="flex-1 px-4 py-14 text-center text-sm text-muted-foreground" role="status">Buscando as suas documentações…</main>
  if (!salvas.length && !remotas.length) return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Time />
        <h1 className="text-2xl font-semibold tracking-tight">De qual produto é a documentação?</h1>
        <p className="mt-2 text-muted-foreground">O produto define o template e o lugar da página no Confluence.</p>
        <div className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {N.P.areas.map((a) => (
            <section key={a.id}>
              <h2 className="border-b pb-2 text-sm font-medium text-muted-foreground">{a.nome}</h2>
              <ul className="-mx-2 mt-1.5">
                {N.P.produtos.filter((p) => p.area === a.id).map((p) => <li key={p.id}><Button variant="ghost" className="h-9 w-full justify-start px-2 hover:bg-accent hover:text-accent-foreground" onClick={() => aoEscolher(p.id)}>{p.nome}</Button></li>)}
              </ul>
            </section>
          ))}
        </div>
        <Exemplos aoExemplo={aoExemplo} />
      </div>
    </main>
  )

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><Time /><h1 className="text-2xl font-semibold tracking-tight">Suas documentações</h1></div>
          <Button id="nova" className="h-11 sm:h-9 sm:px-3" onClick={aoNova}><PlusIcon data-icon="inline-start" />Nova documentação</Button>
        </div>
        <div className="mt-6 hidden grid-cols-[1fr_9rem_7.5rem_5.5rem_6.5rem_7rem] gap-4 border-b pb-2 text-xs font-medium text-muted-foreground md:grid">
          <span>Título</span><span>Produto</span><span>Template</span><span>Situação</span><span>Última edição</span><span className="sr-only">Ações</span>
        </div>
        <ul id="lista" className="mt-4 divide-y border-y md:mt-0 md:border-t-0">
          {salvas.map((s) => {
            const g = N.gerar(s.doc), n = g.erros.length, produto = N.produto(s.doc.produto)!.nome, tipo = N.T.tipos[s.doc.tipo].nome, sit = s.publicada ? "Publicada" : n ? (n === 1 ? "Falta 1" : `Faltam ${n}`) : "Pronta"
            const v = s.doc.valores, cod = N.historia(v.historia)?.codigo, titulo = [v.assunto, cod && (v.assunto ? `(${cod})` : cod)].filter(Boolean).join(" ") || "Sem assunto"
            return (
              <li key={s.id} className={cn("group relative grid items-center gap-x-4 py-3 hover:bg-muted/50 md:min-h-14 md:py-0", COLUNAS)}>
                <button type="button" onClick={() => aoAbrir(s.id)} className="line-clamp-2 text-left font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50 md:line-clamp-1">{titulo}</button>
                <span className="col-start-1 truncate text-sm text-muted-foreground md:col-start-auto">{produto}<span className="md:hidden"> · {tipo}</span></span>
                <span className="hidden truncate text-sm text-muted-foreground md:block">{tipo}</span>
                <span className={cn("col-start-1 text-sm md:col-start-auto", s.publicada ? "font-medium text-primary" : n ? "text-muted-foreground" : "font-medium")}>{sit}<span className="font-normal text-muted-foreground md:hidden"> · {quando(s.em)}</span></span>
                <span className="hidden text-sm text-muted-foreground tabular-nums md:block">{quando(s.em)}</span>
                <div className="contents md:flex md:items-center md:justify-between">
                {s.publicada ? <Abrir link={s.publicada.link} titulo={titulo} /> : <span className="hidden md:block" />}
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative z-10 col-start-2 row-span-3 row-start-1 size-11 md:col-start-auto md:row-span-1 md:row-start-auto md:size-8" aria-label={"Ações de " + titulo} />}><EllipsisIcon /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => aoAbrir(s.id)}>{s.publicada ? "Ver" : "Continuar"}</DropdownMenuItem>
                    {s.publicada && <DropdownMenuItem onClick={() => abrirPagina(s.publicada!.link)}>Abrir no Confluence</DropdownMenuItem>}
                    <DropdownMenuItem onClick={() => aoDuplicar(s)}>Duplicar</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => setApaga(s)}>Apagar</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                </div>
              </li>
            )
          })}
          {remotas.map((x) => <NoConfluence key={x.id} x={x} />)}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Rascunhos ficam só neste navegador. As publicadas vêm do Confluence.{minhas === undefined && " Buscando as publicadas…"}{minhas === null && " Agora não deu para buscar as que você publicou de outro computador."}</p>
        <Exemplos aoExemplo={aoExemplo} />
      </div>
      <AlertDialog open={!!apaga} onOpenChange={(o) => !o && setApaga(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Apagar esta documentação?</AlertDialogTitle><AlertDialogDescription>Ela sai deste navegador e não dá para desfazer. O que já está no Confluence continua lá.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { aoApagar(apaga!.id); setApaga(null) }}>Apagar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
