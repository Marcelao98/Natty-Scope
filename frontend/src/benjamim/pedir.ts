import { api } from '../api'
import { ler, type ConfigBenjamim } from './config'
import { pedirPeloBenjamim } from './servico'

/** O Tradutor precisa do terminal (nattyscope traduzir): só o Claude Code do PC faz. */
const SO_CLAUDE = new Set(['tradutor'])

export interface Retorno { via: 'benjamim' | 'claude-code'; mensagem: string }

/**
 * Pede agentes para um vídeo. Com o Benjamim ligado nos Ajustes, o agente trabalha pelo Benjamim, só dentro da
 * pasta do vídeo; senão (ou para o Tradutor) o pedido é anotado e o Claude Code do PC faz, como sempre.
 */
/** Com o Benjamim embutido, o token muda a cada vez que o painel abre: pede o de agora ao servidor. */
export async function atualizar(cfg: ConfigBenjamim): Promise<ConfigBenjamim> {
  if (!cfg.ligado || !cfg.embutido) return cfg
  const e = await api.ligarBenjamim()
  if (!e.ligado) throw new Error(e.erro || 'O Benjamim não ligou.')
  return { ...cfg, url: e.url, token: e.token }
}

export async function pedirAgentes(slug: string, ids: string[], objetivo: string): Promise<Retorno> {
  const cfg = await atualizar(ler())
  const pelaBenjamim = cfg.ligado ? ids.filter(i => !SO_CLAUDE.has(i)) : []
  const pelaClaude = ids.filter(i => !pelaBenjamim.includes(i))
  const partes: string[] = []
  for (const id of pelaBenjamim) {
    const r = await pedirPeloBenjamim(cfg, slug, id, objetivo)
    partes.push(`${r.quem} escreveu ${r.arquivo}${r.pulados.length ? ` (antes: ${r.pulados.join('; ')})` : ''}`)
  }
  if (pelaClaude.length) {
    await api.pedirAgentes(slug, pelaClaude, objetivo)
    partes.push('pedido anotado para o Claude Code do PC')
  }
  return { via: pelaBenjamim.length ? 'benjamim' : 'claude-code', mensagem: partes.join('; ') }
}
