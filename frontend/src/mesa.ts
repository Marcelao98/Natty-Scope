import type { Detalhe, TelaVisual } from './tipos'
import type { Fala, MarcaTela } from './aparelhos/Fita'

export interface Linha { inicio: number; fim: number; quem: string; pessoa: number; texto: string; duvida: boolean; trechos: string[] }

const RE_QUEM = /^(Pessoa \d+|Eu|Outros|Desconhecido|[A-ZÀ-Ú][\wÀ-ú]{1,20}( [A-ZÀ-Ú][\wÀ-ú]{1,20})?):\s+([\s\S]*)$/

/** Cada parágrafo da transcrição vira uma linha com quem falou (se a transcrição diz) e quando começa e termina. */
export function linhasDe(d: Detalhe): Linha[] {
  const ordem: string[] = []
  const base = d.paragrafos.map((p, i) => {
    const m = RE_QUEM.exec(p.texto)
    const quem = m ? m[1] : ''
    if (quem && !ordem.includes(quem)) ordem.push(quem)
    return { p, i, quem, texto: m ? m[3] : p.texto }
  })
  return base.map(({ p, i, quem, texto }) => {
    const inicio = p.inicio_s ?? 0
    const proximo = d.paragrafos[i + 1]?.inicio_s
    const fim = Math.min(proximo ?? Infinity, inicio + 6 + texto.length / 14)
    return { inicio, fim: Math.max(fim, inicio + 2), quem, pessoa: Math.max(0, ordem.indexOf(quem)), texto, duvida: p.duvidoso, trechos: p.trechos }
  })
}

export function duracaoDe(d: Detalhe, linhas: Linha[]): number {
  const c = Number((d.cabecalho as { duracao_s?: number }).duracao_s)
  if (c > 0) return c
  const ultimo = linhas[linhas.length - 1]
  return ultimo ? Math.ceil(ultimo.fim + 5) : 60
}

export function falasDaFita(linhas: Linha[]): Fala[] {
  return linhas.map((l) => ({ inicio: l.inicio, fim: l.fim, pessoa: l.pessoa, duvida: l.duvida }))
}

export function marcasDeTela(telas: TelaVisual[]): MarcaTela[] {
  return telas.map((t) => ({ t: t.inicio, titulo: (t.texto || '').split('\n').find((x) => x.trim()) ?? 'tela' }))
}

/** Índice do último item que já começou em `pos` (0 se nenhum). */
export function indiceEm<T>(itens: T[], inicio: (x: T) => number, pos: number): number {
  let r = 0
  itens.forEach((x, k) => { if (inicio(x) <= pos) r = k })
  return r
}

/** O pedido de um trecho marcado, em palavras, para o objetivo dos agentes. */
export function objetivoDoTrecho(ms: (s: number) => string, a: number | null, b: number | null): string {
  return a != null && b != null && b > a ? `só o trecho de ${ms(a)} a ${ms(b)}` : ''
}
