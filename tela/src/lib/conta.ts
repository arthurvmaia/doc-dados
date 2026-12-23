import { useCallback, useEffect, useState } from "react"

// A conta Atlassian de quem está usando. O token vai uma vez para o servidor local e não fica no navegador.
export type Conta = { entrou: boolean; nome: string | null; email: string | null; aviso: string | null; podeLembrar: boolean; erro: string | null; lembrou?: string | null }
export type Resposta = { ok: boolean; status: number; j: Record<string, unknown> }

export async function chamar(rota: string, corpo: unknown): Promise<Resposta> {
  const r = await fetch("/api/" + rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) })
  return { ok: r.ok, status: r.status, j: await r.json() }
}

/* null: a tela foi aberta sem o servidor (duplo clique no index.html). Aí só dá para copiar e baixar. */
export function useConta() {
  const [conta, setConta] = useState<Conta | null>(null)
  const ver = useCallback(async () => { try { const r = await fetch("/api/estado"); if (r.ok) setConta(await r.json()) } catch { /* servidor fechado: mantém o que havia */ } }, [])
  useEffect(() => { if (location.protocol.startsWith("http")) void ver() }, [ver])
  return { conta, setConta, ver }
}
