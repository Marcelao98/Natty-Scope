import type { Cerebro } from './cerebro'
import type { Zonas } from './permissao'

export interface Resultado { cerebro: Cerebro; texto: string; pulados: { cerebro: Cerebro; erro: string }[] }

/**
 * Fila de reserva: tenta o primeiro agente (Claude Code, por padrão) e, se ele falhar (cota, login,
 * offline), passa para o próximo (Codex, depois OpenCode). Quem falhou descansa por um tempo.
 */
export class FilaDeCerebros {
  private castigo = new Map<string, number>()
  private erros = new Map<string, string>()
  private respondeu = new Set<string>()
  cerebros: Cerebro[]
  private opcoes: { castigoMs?: number; agora?: () => number }

  constructor(cerebros: Cerebro[], opcoes: { castigoMs?: number; agora?: () => number } = {}) {
    this.cerebros = cerebros; this.opcoes = opcoes
  }

  private agora() { return (this.opcoes.agora ?? Date.now)() }

  /** Situação de cada um, para a tela de Ajustes. */
  estado() {
    return this.cerebros.map(c => {
      const descansando = (this.castigo.get(c.id) ?? 0) > this.agora()
      const situacao = descansando ? 'descansando' as const : this.respondeu.has(c.id) ? 'ok' as const : 'nao_testado' as const
      return { id: c.id, nome: c.nome, situacao, erro: this.erros.get(c.id) }
    })
  }

  async executar(prompt: string, zonas: Zonas, sinal?: AbortSignal): Promise<Resultado> {
    const pulados: Resultado['pulados'] = []
    const livres = this.cerebros.filter(c => (this.castigo.get(c.id) ?? 0) <= this.agora())
    for (const c of livres.length ? livres : this.cerebros) {
      try {
        const texto = await c.executar(prompt, zonas, sinal)
        this.castigo.delete(c.id); this.erros.delete(c.id); this.respondeu.add(c.id)
        return { cerebro: c, texto, pulados }
      } catch (e) {
        if (sinal?.aborted) throw e
        const msg = ((e as Error).message || String(e)).slice(0, 200)
        this.castigo.set(c.id, this.agora() + (this.opcoes.castigoMs ?? 10 * 60_000))
        this.erros.set(c.id, msg); this.respondeu.delete(c.id)
        pulados.push({ cerebro: c, erro: msg })
      }
    }
    throw Object.assign(new Error('nenhum agente respondeu'), { pulados })
  }
}
