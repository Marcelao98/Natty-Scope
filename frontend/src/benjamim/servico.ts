import { api } from '../api'
import { CerebroBenjamim } from './cerebro'
import { ConexaoBenjamim } from './conexao'
import { nomeAgente, type ConfigBenjamim } from './config'
import { FilaDeCerebros } from './fila'

let atual: { chave: string; conexao: ConexaoBenjamim; fila: FilaDeCerebros } | null = null

function montar(cfg: ConfigBenjamim) {
  const chave = JSON.stringify([cfg.url, cfg.token, cfg.fila])
  if (atual?.chave === chave) return atual
  atual?.conexao.fechar()
  const conexao = new ConexaoBenjamim({ url: cfg.url, token: cfg.token })
  atual = { chave, conexao, fila: new FilaDeCerebros(cfg.fila.map(id => new CerebroBenjamim(conexao, { id, label: nomeAgente(id) }))) }
  return atual
}

export const estadoDaFila = (cfg: ConfigBenjamim) => montar(cfg).fila.estado()

/** Conecta e lista os agentes que o Benjamim conhece (usado no "Testar" dos Ajustes). */
export async function testar(cfg: ConfigBenjamim) {
  const con = new ConexaoBenjamim({ url: cfg.url, token: cfg.token, timeoutMs: 4000 })
  try { return await con.agentes() } finally { con.fechar() }
}

/** Manda um agente da Natty trabalhar no vídeo e marca o pedido como feito. Devolve quem fez e o arquivo. */
export async function pedirPeloBenjamim(cfg: ConfigBenjamim, slug: string, agente: string, objetivo: string, sinal?: AbortSignal) {
  const b = await api.briefing(slug, agente, objetivo)
  const { fila } = montar(cfg)
  const r = await fila.executar(b.prompt, { pasta: b.pasta, leitura: b.leitura_extra }, sinal)
  await api.concluido(slug, agente, b.saida)
  return { quem: r.cerebro.nome, arquivo: b.saida, pulados: r.pulados.map(p => `${p.cerebro.nome}: ${p.erro}`) }
}
