import { ConexaoBenjamim, ErroBenjamim, type Msg } from './conexao'
import { decidir, opcaoPara, type Zonas } from './permissao'

/** Quem executa um pedido. Lança erro se não conseguir (sem cota, offline, recusa...). */
export interface Cerebro {
  readonly id: string
  readonly nome: string
  executar(prompt: string, zonas: Zonas, sinal?: AbortSignal): Promise<string>
}

/** Um agente do Benjamim (Claude Code, Codex, OpenCode...) trabalhando dentro da pasta do vídeo. */
export class CerebroBenjamim implements Cerebro {
  private conexao: ConexaoBenjamim
  private agente: { id: string; label: string }
  private timeoutMs: number
  private modelo?: string
  /** Recusas e permissões dadas (o chamador mostra no log). */
  recusas: string[] = []

  constructor(conexao: ConexaoBenjamim, agente: { id: string; label: string }, opcoes: { timeoutMs?: number; modelo?: string } = {}) {
    this.conexao = conexao; this.agente = agente
    this.timeoutMs = opcoes.timeoutMs ?? 10 * 60_000   // agente que escreve arquivo leva minutos
    this.modelo = opcoes.modelo
  }
  get id() { return this.agente.id }
  get nome() { return this.agente.label }

  async executar(prompt: string, zonas: Zonas, sinal?: AbortSignal): Promise<string> {
    await this.conexao.conectar()
    // uma sessão por pedido, com a pasta do vídeo como pasta de trabalho
    const r = await this.conexao.pedir({ type: 'session.create', agentId: this.agente.id, cwd: zonas.pasta, ...(this.modelo ? { model: this.modelo } : {}) })
    const sid = r.sessionId as string
    const fecharSessao = () => { try { this.conexao.enviar({ type: 'session.close', sessionId: sid }) } catch { /* conexão já caiu */ } }
    return new Promise<string>((ok, erro) => {
      const textos = new Map<string, string>()
      // o Benjamim só manda `title` e as opções no pedido; o que a ferramenta faz vem antes, no evento tool_call
      const ferramentas = new Map<string, Record<string, unknown>>()
      let reqPrompt = ''
      const cancelar = () => { try { this.conexao.enviar({ type: 'prompt.cancel', sessionId: sid }) } catch { /* conexão já caiu */ } }
      const fim = (e?: Error) => {
        clearTimeout(t); parar(); sinal?.removeEventListener('abort', abortar); fecharSessao()
        if (e) erro(e); else ok([...textos.values()].join('\n').trim())
      }
      const abortar = () => { cancelar(); fim(new ErroBenjamim('cancelado', 'cancelado')) }
      const t = setTimeout(() => { cancelar(); fim(new ErroBenjamim('timeout', `${this.nome} demorou demais`)) }, this.timeoutMs)
      sinal?.addEventListener('abort', abortar)
      const parar = this.conexao.ouvir((m: Msg) => {
        if (m.type === '__fechou') return fim(new ErroBenjamim('fechou', 'conexão com o Benjamim caiu'))
        if (m.type === 'error' && (m.reqId === reqPrompt || m.sessionId === sid)) return fim(new ErroBenjamim(m.code, m.message))
        if (m.type !== 'event') return
        const ev = m.event as Msg
        if (ev.type === 'status' && ev.agentId === this.agente.id && ev.state === 'crashed') return fim(new ErroBenjamim('crash', `${this.nome} caiu`))
        if (ev.sessionId !== sid) return
        switch (ev.type) {
          case 'message_delta': textos.set(ev.messageId, (textos.get(ev.messageId) ?? '') + ev.text); break
          case 'tool_call': ferramentas.set(ev.toolCallId, ev); break
          case 'permission_request': {
            const opcoes = (ev.options ?? []) as { optionId: string; kind: string }[]
            const v = decidir({ toolCall: (ev.toolCallId && ferramentas.get(ev.toolCallId)) || { title: ev.title } }, zonas)
            if (!v.permitir) this.recusas.push(v.porque)
            const o = opcaoPara(v, opcoes)
            try {
              if (o) this.conexao.enviar({ type: 'permission.respond', requestId: ev.requestId, optionId: o.optionId })
              else cancelar()   // sem opção para responder: melhor parar do que deixar passar
            } catch { /* conexão já caiu */ }
            break
          }
          case 'error': return fim(new ErroBenjamim(ev.code, ev.message))
          case 'turn_end':
            if (ev.stopReason === 'end_turn' || ev.stopReason === 'max_turn_requests') return fim()
            return fim(new ErroBenjamim(ev.stopReason, `${this.nome} parou: ${ev.stopReason}`))
        }
      })
      try { reqPrompt = this.conexao.enviar({ type: 'prompt.send', sessionId: sid, text: prompt }) }
      catch (e) { fim(e as Error) }
    })
  }
}
