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

function Formulario({ conta, aoEntrar }: { conta: Conta | null; aoEntrar: (c: Conta) => void }) {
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
    <form className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <div className="grid gap-1.5"><label htmlFor="login-email" className="text-sm font-medium">E-mail</label><Input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="grid gap-1.5"><label htmlFor="login-token" className="text-sm font-medium">Token de acesso</label><Input id="login-token" type="password" autoComplete="new-password" value={token} onChange={(e) => setToken(e.target.value)} />
        <p className="text-sm text-muted-foreground">Não é a sua senha. <a className="font-medium text-primary underline underline-offset-4" href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener">Criar um token na Atlassian</a></p></div>
      {conta?.podeLembrar && <label className="flex items-start gap-2.5 text-sm"><Checkbox id="login-lembrar" className="mt-0.5" checked={lembrar} onCheckedChange={(v) => setLembrar(v === true)} /><span>Lembrar neste computador<span className="block text-muted-foreground">Fica cifrado pelo Windows, só para o seu usuário.</span></span></label>}
      {(erro ?? conta?.erro) && <p role="alert" className="text-sm text-destructive">{erro ?? conta?.erro}</p>}
      <Button type="submit" className="h-10" disabled={indo}>{indo ? "Entrando…" : "Entrar"}</Button>
    </form>
  )
}

/* Primeira tela: sem a conta não se vê documentação nenhuma. */
export function Entrada({ conta, aoEntrar }: { conta: Conta; aoEntrar: (c: Conta) => void }) {
  return (
    <main id="entrada" className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <img src="marca/compass-uol.png" alt="Compass UOL" className="h-7 w-auto" />
      <div className="mt-8 w-full max-w-md rounded-xl border bg-card p-6 sm:p-8">
        <p id="time" className="text-sm font-medium text-primary">Documentação do Time de Dados</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Entre com a sua conta Atlassian</h1>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">É a mesma do Jira e do Confluence. Você vê as suas documentações e publica no seu nome.</p>
        <Formulario conta={conta} aoEntrar={aoEntrar} />
      </div>
    </main>
  )
}

/* O acesso venceu com uma documentação aberta: entra de novo sem sair dela. */
export function Entrar({ aberto, conta, aoFechar, aoEntrar }: { aberto: boolean; conta: Conta | null; aoFechar: () => void; aoEntrar: (c: Conta) => void }) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => { if (!a) aoFechar() }}>
      <DialogContent id="login" className="gap-5 sm:max-w-md">
        <DialogHeader><DialogTitle>Entre com a sua conta Atlassian</DialogTitle><DialogDescription>É a mesma do Jira e do Confluence. A documentação sai publicada no seu nome.</DialogDescription></DialogHeader>
        <Formulario conta={conta} aoEntrar={aoEntrar} />
      </DialogContent>
    </Dialog>
  )
}
