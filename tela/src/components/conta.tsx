import { CircleUserIcon, LogOutIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { chamar, type Conta } from "@/lib/conta"

export function BotaoConta({ conta, aoEntrar, aoSair }: { conta: Conta | null; aoEntrar: () => void; aoSair: (c: Conta) => void }) {
  if (!conta) return null
  if (!conta.entrou) return <Button id="entrar" variant="outline" className="max-sm:h-10" onClick={aoEntrar}><CircleUserIcon data-icon="inline-start" />Entrar</Button>
  const sair = async () => { try { const r = await chamar("sair", {}); if (r.ok) aoSair(r.j as unknown as Conta); else toast.error("Não deu para apagar o acesso lembrado", { description: "Apague a pasta doc-dados em %LOCALAPPDATA%." }) } catch { toast.error("A ferramenta foi fechada", { description: "Abra de novo pelo ABRIR.cmd." }) } }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button id="conta" variant="ghost" className="max-w-44 max-sm:size-10" aria-label={"Conta: " + conta.nome} />}><CircleUserIcon /><span className="hidden truncate md:inline">{conta.nome}</span></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-1.5 text-sm"><p className="truncate font-medium">{conta.nome}</p><p className="truncate text-muted-foreground">{conta.email}</p>{conta.aviso && <p className="mt-2 text-destructive">{conta.aviso}</p>}</div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void sair()}><LogOutIcon />Sair</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Entrar({ aberto, conta, aoFechar, aoEntrar }: { aberto: boolean; conta: Conta | null; aoFechar: () => void; aoEntrar: (c: Conta) => void }) {
  const [email, setEmail] = useState(""), [token, setToken] = useState(""), [lembrar, setLembrar] = useState(false), [erro, setErro] = useState<string | null>(null), [indo, setIndo] = useState(false)
  const enviar = async () => {
    if (indo) return
    if (!email.trim() || !token.trim()) { setErro("Preencha o e-mail e o token."); return }
    setIndo(true); setErro(null)
    try {
      const r = await chamar("entrar", { email, token, lembrar })
      if (r.ok) { const c = r.j as unknown as Conta; setToken(""); aoEntrar(c); if (c.lembrou) toast.warning(c.lembrou, { position: "top-center" }) } else setErro(String(r.j.erro))
    } catch { setErro("A ferramenta foi fechada. Abra de novo pelo ABRIR.cmd.") }
    setIndo(false)
  }
  return (
    <Dialog open={aberto} onOpenChange={(a) => { if (!a && !indo) { setToken(""); setErro(null); aoFechar() } }}>
      <DialogContent id="login" className="gap-5 sm:max-w-md">
        <DialogHeader><DialogTitle>Entre com a sua conta Atlassian</DialogTitle><DialogDescription>É a mesma do Jira e do Confluence. A documentação sai publicada no seu nome.</DialogDescription></DialogHeader>
        <form className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); void enviar() }}>
          <div className="grid gap-1.5"><label htmlFor="login-email" className="text-sm font-medium">E-mail</label><Input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="grid gap-1.5"><label htmlFor="login-token" className="text-sm font-medium">Token de acesso</label><Input id="login-token" type="password" autoComplete="new-password" value={token} onChange={(e) => setToken(e.target.value)} />
            <p className="text-sm text-muted-foreground">Não é a sua senha. <a className="font-medium text-primary underline underline-offset-4" href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener">Criar um token na Atlassian</a></p></div>
          {conta?.podeLembrar && <label className="flex items-start gap-2.5 text-sm"><Checkbox id="login-lembrar" className="mt-0.5" checked={lembrar} onCheckedChange={(v) => setLembrar(v === true)} /><span>Lembrar neste computador<span className="block text-muted-foreground">Fica cifrado pelo Windows, só para o seu usuário.</span></span></label>}
          {(erro ?? conta?.erro) && <p role="alert" className="text-sm text-destructive">{erro ?? conta?.erro}</p>}
          <Button type="submit" className="h-10" disabled={indo}>{indo ? "Entrando…" : "Entrar"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
