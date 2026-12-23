import { Fragment } from "react"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import type { Saida } from "@/lib/nucleo"

export function Previa({ g, id = "previa", rotulo = "Salvar em:" }: { g: Saida; id?: string; rotulo?: string }) {
  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <Breadcrumb id={id === "previa" ? "caminho" : undefined} aria-label="Onde salvar no Confluence" className="mb-4">
        <BreadcrumbList className="gap-1 text-xs">
          <BreadcrumbItem className="font-medium text-foreground">{rotulo}</BreadcrumbItem>
          {g.caminho.slice(0, -1).map((x, i, l) => <Fragment key={i}><BreadcrumbItem data-nivel>{i === l.length - 1 ? <BreadcrumbPage className="font-medium text-primary">{x}</BreadcrumbPage> : x}</BreadcrumbItem>{i < l.length - 1 && <BreadcrumbSeparator />}</Fragment>)}
        </BreadcrumbList>
      </Breadcrumb>
      <article id={id} className="doc rounded-lg border bg-card p-5 sm:p-8">
        <h1>{g.titulo}</h1>
        {/* O HTML vem do núcleo, que escapa tudo o que a pessoa digita. */}
        <div dangerouslySetInnerHTML={{ __html: g.html }} />
      </article>
    </div>
  )
}
