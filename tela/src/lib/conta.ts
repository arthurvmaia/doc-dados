import { useCallback, useEffect, useState } from "react"

// A conta Atlassian de quem está usando. O token vai uma vez para o servidor local e não fica no navegador.
export type Conta = { entrou: boolean; nome: string | null; email: string | null; aviso: string | null; podeLembrar: boolean; erro: string | null; lembrou?: string | null }
export type Resposta = { ok: boolean; status: number; j: Record<string, unknown> }

export async function chamar(rota: string, corpo: unknown): Promise<Resposta> {
  const r = await fetch("/api/" + rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) })
  return { ok: r.ok, status: r.status, j: await r.json() }
}

export type Remota = { id: string; titulo: string; link: string; em: number }

/* conta null: a tela foi aberta sem o servidor (duplo clique no index.html). Aí só dá para copiar e baixar. */
export function useConta() {
  const [conta, setConta] = useState<Conta | null>(null), [vendo, setVendo] = useState(() => location.protocol.startsWith("http"))
  const ver = useCallback(async () => { try { const r = await fetch("/api/estado"); if (r.ok) setConta(await r.json()) } catch { /* servidor fechado: mantém o que havia */ } }, [])
  useEffect(() => { if (location.protocol.startsWith("http")) void ver().finally(() => setVendo(false)) }, [ver])
  return { conta, setConta, ver, vendo }
}

/* O que a pessoa já publicou no Confluence. undefined: buscando. null: não deu para buscar. */
export function useMinhas(email: string | null, vez: unknown) {
  const [r, setR] = useState<{ email: string; docs: Remota[] | null }>()
  useEffect(() => {
    if (!email) return
    let vale = true
    fetch("/api/minhas", { signal: AbortSignal.timeout(12000) }).then(async (x) => x.ok ? ((await x.json()) as { docs: Remota[] }).docs : null).catch(() => null).then((docs) => { if (vale) setR({ email, docs }) })
    return () => { vale = false }
  }, [email, vez])
  return !email ? [] : r?.email === email ? r.docs : undefined
}
