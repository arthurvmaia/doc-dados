import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { N } from "@/lib/nucleo"

export function EscolherProduto({ aoEscolher, className }: { aoEscolher: (id: string) => void; className?: string }) {
  return (
    <Command className={className}>
      <CommandInput placeholder="Buscar produto" />
      <CommandList className="max-h-[min(24rem,60dvh)]">
        <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
        {N.P.areas.map((a) => (
          <CommandGroup key={a.id} heading={a.nome}>
            {N.P.produtos.filter((p) => p.area === a.id).map((p) => <CommandItem key={p.id} value={p.nome} keywords={[a.nome]} onSelect={() => aoEscolher(p.id)}>{p.nome}</CommandItem>)}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  )
}
