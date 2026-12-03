import { describe, expect, it } from 'vitest'
import { CerebroBenjamim } from './cerebro'
import { ConexaoBenjamim, type FabricaWS } from './conexao'

/** Benjamim de mentira: responde ao hello, cria sessão e, no prompt, pede permissões e termina o turno. */
function servidorFalso(pedidos: Record<string, unknown>[]) {
  const enviados: Record<string, unknown>[] = []
  class WS {
    onopen: ((e: unknown) => void) | null = null; onmessage: ((e: { data: unknown }) => void) | null = null
    onclose = null; onerror = null; readyState = 1
    constructor() { setTimeout(() => this.onopen?.({}), 0) }
    private dizer(m: unknown) { setTimeout(() => this.onmessage?.({ data: JSON.stringify(m) }), 0) }
    send(d: string) {
      const m = JSON.parse(d); enviados.push(m)
      if (m.type === 'hello') this.dizer({ type: 'hello.ok' })
      else if (m.type === 'session.create') this.dizer({ type: 'session.created', reqId: m.reqId, sessionId: 's1' })
      else if (m.type === 'prompt.send') {
        pedidos.forEach((p, i) => {
          // como o Benjamim manda de verdade: tool_call primeiro, depois o pedido só com título e opções
          this.dizer({ type: 'event', event: { type: 'tool_call', sessionId: 's1', toolCallId: `t${i}`, title: String(p.title ?? 'Tool'), status: 'pending', ...p } })
          this.dizer({ type: 'event', event: { type: 'permission_request', sessionId: 's1', requestId: `q${i}`, toolCallId: `t${i}`, title: String(p.title ?? 'Tool'), options: [{ optionId: 'ok', name: 'Sim', kind: 'allow_once' }, { optionId: 'no', name: 'Não', kind: 'reject_once' }] } })
        })
        this.dizer({ type: 'event', event: { type: 'message_delta', sessionId: 's1', messageId: 'm', text: 'ata-geral.md' } })
        this.dizer({ type: 'event', event: { type: 'turn_end', sessionId: 's1', stopReason: 'end_turn' } })
      }
    }
    close() { /* nada */ }
  }
  return { WS: WS as unknown as FabricaWS, enviados }
}

describe('cérebro do Benjamim', () => {
  it('trabalha na pasta do vídeo, permite escrita ali e recusa terminal', async () => {
    const { WS, enviados } = servidorFalso([
      { kind: 'edit', locations: ['/v/aula/ata-geral.md'] },
      { kind: 'execute', title: 'rm -rf /' },
    ])
    const c = new CerebroBenjamim(new ConexaoBenjamim({ url: 'http://x', token: 't', WebSocket: WS }), { id: 'claude', label: 'Claude Code' })
    const texto = await c.executar('faça a ata', { pasta: '/v/aula', leitura: [] })
    expect(texto).toBe('ata-geral.md')
    expect(enviados.find(m => m.type === 'session.create')).toMatchObject({ cwd: '/v/aula', agentId: 'claude' })
    const respostas = enviados.filter(m => m.type === 'permission.respond').map(m => m.optionId)
    expect(respostas).toEqual(['ok', 'no'])
    expect(c.recusas).toHaveLength(1)
    expect(enviados.some(m => m.type === 'session.close')).toBe(true)
  })
})
