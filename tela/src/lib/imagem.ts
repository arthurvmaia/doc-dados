import type { Saida } from "@/lib/nucleo"

/** Transforma o desenho em PNG, no navegador, para anexar na página. Devolve null se não der: a doc sai sem a imagem, com aviso. */
export async function emPng(f: NonNullable<Saida["fluxograma"]>): Promise<string | null> {
  const url = URL.createObjectURL(new Blob([f.svg], { type: "image/svg+xml" }))
  try {
    const i = new Image(); i.src = url; await i.decode()
    const k = Math.min(2, 4000 / Math.max(f.largura, f.altura)), c = document.createElement("canvas")
    c.width = Math.round(f.largura * k); c.height = Math.round(f.altura * k)
    c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height)
    return c.toDataURL("image/png").split(",")[1] || null
  } catch { return null } finally { URL.revokeObjectURL(url) }
}
