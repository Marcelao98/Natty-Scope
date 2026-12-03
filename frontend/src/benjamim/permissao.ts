/**
 * O que um agente pode fazer quando pede permissão ao Benjamim.
 *
 * A Natty só deixa o agente ler e escrever arquivo dentro da pasta do vídeo (e ler os textos dos agentes
 * em `.claude/agents/`). Terminal, rede e qualquer ferramenta que não dê para conferir são recusados.
 */

export interface Opcao { optionId: string; kind: string }
export interface PedidoPermissao { options?: Opcao[]; toolCall?: Record<string, unknown>; tool?: Record<string, unknown>; [k: string]: unknown }
export interface Zonas { pasta: string; leitura: string[] }

/** Caminho sem `..`, com barras normais e sem barra no fim. */
export function limpar(caminho: string): string {
  const partes: string[] = []
  for (const p of caminho.replace(/\\/g, '/').split('/')) {
    if (p === '..') partes.pop()
    else if (p && p !== '.') partes.push(p)
  }
  return (caminho.startsWith('/') ? '/' : '') + partes.join('/')
}

export function dentroDe(caminho: string, pasta: string): boolean {
  const c = limpar(caminho), p = limpar(pasta)
  return !!p && (c === p || c.startsWith(p + '/'))
}

/** Caminhos que o pedido de ferramenta menciona (formato ACP: `locations`; ou `rawInput` do Claude Code). */
function caminhosDe(t: Record<string, unknown>): string[] {
  const achados: string[] = []
  const locais = t.locations
  if (Array.isArray(locais)) for (const l of locais) {
    if (typeof l === 'string') achados.push(l)   // formato do Benjamim: lista de caminhos
    else if (l && typeof (l as { path?: unknown }).path === 'string') achados.push((l as { path: string }).path)
  }
  const entrada = (t.rawInput ?? t.input) as Record<string, unknown> | undefined
  if (entrada && typeof entrada === 'object') {
    for (const k of ['file_path', 'path', 'filePath', 'notebook_path']) if (typeof entrada[k] === 'string') achados.push(entrada[k] as string)
  }
  return achados
}

export type Veredito = { permitir: true; porque: string } | { permitir: false; porque: string }

/** Decide, só pelo pedido, se a ferramenta pode rodar. Na dúvida, recusa. */
export function decidir(pedido: PedidoPermissao, zonas: Zonas): Veredito {
  const t = (pedido.toolCall ?? pedido.tool ?? pedido) as Record<string, unknown>
  const tipo = String(t.kind ?? '').toLowerCase()
  const nome = String(t.name ?? t.toolName ?? t.title ?? '')   // o Benjamim manda `title`, `kind`, `rawInput` e `locations` no evento tool_call
  if (['execute', 'fetch', 'delete', 'move', 'switch_mode'].includes(tipo) || /bash|shell|terminal|webfetch|websearch|curl/i.test(nome)) {
    return { permitir: false, porque: 'terminal e rede não são permitidos' }
  }
  const caminhos = caminhosDe(t)
  if (tipo === 'read' || tipo === 'search') {
    if (caminhos.every(c => dentroDe(c, zonas.pasta) || zonas.leitura.some(z => dentroDe(c, z)))) return { permitir: true, porque: 'leitura permitida' }
    return { permitir: false, porque: 'leitura fora da pasta do vídeo' }
  }
  if (tipo === 'edit') {
    if (caminhos.length && caminhos.every(c => dentroDe(c, zonas.pasta))) return { permitir: true, porque: 'escrita na pasta do vídeo' }
    return { permitir: false, porque: 'só escrevo dentro da pasta do vídeo' }
  }
  return { permitir: false, porque: `ferramenta não reconhecida (${tipo || nome || '?'})` }
}

/** A opção do Benjamim que corresponde ao veredito. Nunca "sempre permitir". */
export function opcaoPara(v: Veredito, opcoes: Opcao[]): Opcao | undefined {
  if (v.permitir) return opcoes.find(o => o.kind === 'allow_once')
  return opcoes.find(o => o.kind === 'reject_once') ?? opcoes.find(o => o.kind === 'reject_always')
}
