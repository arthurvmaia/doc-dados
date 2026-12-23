import { N, temAlgo, type Doc } from "./nucleo"

// Cada documentação fica numa chave própria: duas abas abertas não apagam o trabalho uma da outra.
export type Publicada = { link: string; por: string; em: number }
export type Salva = { id: string; em: number; doc: Doc; publicada?: Publicada; dono?: string }
export const MUDOU = "doc-dados-publicada"
// Cada pessoa vê só as suas. O que foi feito antes de existir login fica com quem entrar primeiro.
let atual: string | null = null
export const usarConta = (email: string | null) => { atual = email?.toLowerCase() ?? null }
const PRE = "doc-dados:", ANTIGA = "doc-dados-v1"
const valida = (d?: Doc) => !!d && !!d.valores && !!N.produto(d.produto)?.tipos.includes(d.tipo)

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
/* Publicada não volta a ser editável: uma tela antiga, que ainda não sabe da publicação, não grava por cima. */
export function gravar(s: Salva): boolean {
  if (!s.publicada && abrirSalva(s.id)?.publicada) { dispatchEvent(new CustomEvent(MUDOU, { detail: s.id })); return true }
  // Quem publica passa a ser o dono.
  const dono = (s.publicada && atual) || s.dono || abrirSalva(s.id)?.dono || atual || undefined
  try { localStorage.setItem(PRE + s.id, JSON.stringify({ ...s, dono })); return true } catch { return false }
}
export function abrirSalva(id: string): Salva | null {
  try { const s = JSON.parse(localStorage.getItem(PRE + id) ?? "") as Salva; return valida(s.doc) ? s : null } catch { return null }
}
export function apagar(id: string) { try { localStorage.removeItem(PRE + id) } catch { /* sem armazenamento */ } }
export function listar(): Salva[] {
  try {
    const v1 = localStorage.getItem(ANTIGA)
    if (v1) { const doc = JSON.parse(v1) as Doc; if (valida(doc) && temAlgo(doc)) gravar({ id: novoId(), em: Date.now(), doc }); localStorage.removeItem(ANTIGA) }
    return Object.keys(localStorage).filter((k) => k.startsWith(PRE)).map((k) => abrirSalva(k.slice(PRE.length))).filter((s): s is Salva => !!s && (!atual || !s.dono || s.dono === atual)).map((s) => { if (atual && !s.dono) gravar(s); return s }).sort((a, b) => b.em - a.em)
  } catch { return [] }
}
export function quando(em: number) {
  const d = new Date(em), dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((dia(new Date()) - dia(d)) / 864e5)
  return n <= 0 ? "hoje, " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : n === 1 ? "ontem" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
}
