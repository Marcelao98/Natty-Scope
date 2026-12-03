import { describe, expect, it } from 'vitest'
import { duracaoDe, indiceEm, linhasDe, marcasDeTela, objetivoDoTrecho } from './mesa'
import type { Detalhe } from './tipos'
import { ms } from './util'

const detalhe = (paragrafos: Detalhe['paragrafos'], cab: Record<string, unknown> = {}): Detalhe => ({ slug: 'a', fonte: {}, cabecalho: cab, paragrafos, falantes: null, nomes: {}, gerados: [], tem_visual: false })
const p = (inicio_s: number, texto: string, duvidoso = false) => ({ inicio_s, horario: '', texto, duvidoso, trechos: [] })

describe('linhasDe', () => {
  it('separa quem falou do texto e numera as pessoas na ordem em que aparecem', () => {
    const l = linhasDe(detalhe([p(0, 'Pessoa 2: Oi.'), p(10, 'Pessoa 1: Olá.'), p(20, 'Pessoa 2: Tudo bem?')]))
    expect(l.map((x) => [x.quem, x.pessoa])).toEqual([['Pessoa 2', 0], ['Pessoa 1', 1], ['Pessoa 2', 0]])
    expect(l[0].texto).toBe('Oi.')
  })
  it('texto sem "quem:" fica inteiro; nome dado pela pessoa também é lido', () => {
    const l = linhasDe(detalhe([p(0, 'Sem quem fala.'), p(5, 'Ana: Eu falo.')]))
    expect(l[0].quem).toBe('')
    expect(l[1].quem).toBe('Ana')
  })
  it('cada linha termina antes da próxima começar', () => {
    const l = linhasDe(detalhe([p(0, 'a'.repeat(400)), p(5, 'b')]))
    expect(l[0].fim).toBe(5)
  })
})

describe('apoio da mesa', () => {
  it('duração: a do cabeçalho, ou o fim da última fala', () => {
    expect(duracaoDe(detalhe([], { duracao_s: 90 }), [])).toBe(90)
    expect(duracaoDe(detalhe([p(30, 'x')]), linhasDe(detalhe([p(30, 'x')])))).toBeGreaterThan(30)
  })
  it('índice da fala atual', () => {
    const itens = [{ t: 0 }, { t: 10 }, { t: 20 }]
    expect(indiceEm(itens, (x) => x.t, 15)).toBe(1)
    expect(indiceEm(itens, (x) => x.t, -1)).toBe(0)
  })
  it('título da tela é a primeira linha com texto', () => {
    expect(marcasDeTela([{ inicio: 3, fim: 9, texto: '\nOrçamento\nitem', frame: null }])).toEqual([{ t: 3, titulo: 'Orçamento' }])
  })
  it('o trecho vira palavras só se for um trecho de verdade', () => {
    expect(objetivoDoTrecho(ms, 60, 125)).toBe('só o trecho de 01:00 a 02:05')
    expect(objetivoDoTrecho(ms, null, 5)).toBe('')
    expect(objetivoDoTrecho(ms, 10, 10)).toBe('')
  })
})
