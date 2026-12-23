import { C, type Leitura } from "./nucleo"

// Tudo acontece no navegador: os arquivos são lidos aqui e nada é enviado.
type Arq = { caminho: string; texto: string }
const LIMITE = 600
type Dir = { name: string; values(): AsyncIterable<{ kind: "file" | "directory"; name: string }>; getDirectoryHandle(n: string): Promise<Dir>; getFileHandle(n: string): Promise<{ getFile(): Promise<File> }> }

export async function lerDiretorio(raiz: Dir): Promise<Leitura> {
  const arqs: Arq[] = []
  async function anda(d: Dir, rel: string, nivel: number): Promise<void> {
    for await (const e of d.values()) {
      if (arqs.length >= LIMITE) return
      const caminho = rel + e.name
      if (e.kind === "directory") { if (nivel < 12 && C.entraNaPasta(e.name)) await anda(await d.getDirectoryHandle(e.name), caminho + "/", nivel + 1) }
      else if (C.interessa(caminho)) { const f = await (await d.getFileHandle(e.name)).getFile(); if (C.interessa(caminho, f.size)) arqs.push({ caminho, texto: await f.text() }) }
    }
  }
  await anda(raiz, "", 0)
  try { const g = await (await raiz.getDirectoryHandle(".git")).getFileHandle("config"); arqs.push({ caminho: ".git/config", texto: await (await g.getFile()).text() }) } catch { /* não é repositório */ }
  return { ...C.ler(raiz.name, arqs), cortou: arqs.length >= LIMITE }
}

export async function lerLista(lista: File[]): Promise<Leitura> {
  const pasta = lista[0]?.webkitRelativePath.split("/")[0] ?? "", rel = (f: File) => f.webkitRelativePath.split("/").slice(1).join("/")
  const servem = lista.filter((f) => C.interessa(rel(f), f.size))
  const arqs = await Promise.all(servem.slice(0, LIMITE).map(async (f) => ({ caminho: rel(f), texto: await f.text() })))
  return { ...C.ler(pasta, arqs), cortou: servem.length > LIMITE }
}

function porInput(): Promise<Leitura | null> {
  return new Promise((res, rej) => {
    const i = document.createElement("input")
    i.type = "file"; i.webkitdirectory = true
    i.onchange = () => (i.files?.length ? lerLista([...i.files]).then(res, rej) : res(null))
    i.oncancel = () => res(null)
    i.click()
  })
}

/** Devolve null se a pessoa desistiu. aoLer avisa quando a leitura começou. */
export async function escolherPasta(aoLer: () => void): Promise<Leitura | null> {
  const w = window as unknown as { showDirectoryPicker?: (o: object) => Promise<Dir> }
  if (!w.showDirectoryPicker) return porInput()
  let d: Dir
  try { d = await w.showDirectoryPicker({ id: "doc-dados", mode: "read" }) } catch (e) { if ((e as Error).name === "AbortError") return null; return porInput() }
  aoLer()
  return lerDiretorio(d)
}
