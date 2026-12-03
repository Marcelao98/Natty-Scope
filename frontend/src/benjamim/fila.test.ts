import { describe, expect, it } from 'vitest'
import type { Cerebro } from './cerebro'
import { FilaDeCerebros } from './fila'

const z = { pasta: '/p', leitura: [] }
const cerebro = (id: string, falha?: string): Cerebro & { chamadas: number } => ({
  id, nome: id, chamadas: 0,
  async executar() { this.chamadas++; if (falha) throw new Error(falha); return `feito por ${id}` },
})

describe('fila de agentes', () => {
  it('usa o primeiro que responde', async () => {
    const a = cerebro('claude'), b = cerebro('codex')
    const r = await new FilaDeCerebros([a, b]).executar('x', z)
    expect(r.texto).toBe('feito por claude'); expect(b.chamadas).toBe(0)
  })
  it('passa para o próximo quando um falha e deixa o que falhou descansar', async () => {
    const a = cerebro('claude', 'sem cota'), b = cerebro('codex')
    const fila = new FilaDeCerebros([a, b])
    const r = await fila.executar('x', z)
    expect(r.cerebro.id).toBe('codex'); expect(r.pulados[0].erro).toBe('sem cota')
    await fila.executar('y', z)
    expect(a.chamadas).toBe(1)   // descansando: não tentou de novo
    expect(fila.estado().map(e => e.situacao)).toEqual(['descansando', 'ok'])
  })
  it('se todos falham, lança o erro com a lista de quem pulou', async () => {
    const fila = new FilaDeCerebros([cerebro('a', 'x'), cerebro('b', 'y')])
    await expect(fila.executar('p', z)).rejects.toMatchObject({ message: 'nenhum agente respondeu', pulados: [{ erro: 'x' }, { erro: 'y' }] })
  })
})
