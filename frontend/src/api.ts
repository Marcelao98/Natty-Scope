import type { Achado, AgenteInfo, Detalhe, Gravacao, ItemSaude, TelaVisual, Trabalho, Video } from './tipos'

/** O token da sessão vem no endereço que a Natty mostra no terminal (`?t=...`). */
const TOKEN = new URLSearchParams(location.search).get('t') ?? ''

export class ErroApi extends Error {
  constructor(mensagem: string, readonly status: number) {
    super(mensagem)
  }
}

async function chamar<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const cabecalhos = new Headers(init.headers)
  cabecalhos.set('X-Natty-Token', TOKEN)
  if (typeof init.body === 'string') cabecalhos.set('Content-Type', 'application/json')
  const r = await fetch(`/api/${caminho}`, { ...init, headers: cabecalhos })
  const dados = await r.json().catch(() => ({}) as Record<string, unknown>)
  if (!r.ok) throw new ErroApi(String((dados as { erro?: string }).erro ?? `Erro ${r.status}`), r.status)
  return dados as T
}

const post = <T>(caminho: string, corpo: unknown = {}) => chamar<T>(caminho, { method: 'POST', body: JSON.stringify(corpo) })

export const api = {
  estado: () => chamar<{ raiz: string; trabalhos: Trabalho[] }>('estado'),
  saude: () => chamar<ItemSaude[]>('saude'),
  biblioteca: () => chamar<Video[]>('biblioteca'),
  video: (slug: string) => chamar<Detalhe>(`video/${encodeURIComponent(slug)}`),
  visual: (slug: string) => chamar<TelaVisual[]>(`video/${encodeURIComponent(slug)}/visual`),
  buscar: (q: string) => chamar<Achado[]>(`buscar?q=${encodeURIComponent(q)}`),
  agentes: () => chamar<{ claude: boolean; lista: AgenteInfo[] }>('agentes'),
  gravacao: () => chamar<Gravacao>('gravacao'),
  iniciarGravacao: (corpo: { microfone?: boolean; tela?: boolean; opcoes?: Record<string, unknown> }) => post<Gravacao>('gravacao', corpo),
  pararGravacao: () => post<Gravacao>('gravacao/parar'),
  novosTrabalhos: (entradas: string[], opcoes: Record<string, unknown>) =>
    post<{ criados: Trabalho[]; recusados: { entrada: string; erro: string }[] }>('trabalhos', { entradas, opcoes }),
  cancelar: (id: string) => post<{ ok: boolean }>(`trabalhos/${id}/cancelar`),
  repetir: (id: string) => post<{ ok: boolean; id: string | null }>(`trabalhos/${id}/repetir`),
  pedirAgentes: (slug: string, agentes: string[], objetivo: string, formatos?: string[]) =>
    post<{ anotados: string[]; claude: boolean }>(`video/${encodeURIComponent(slug)}/agentes`, { agentes, objetivo, formatos }),
  benjamim: () => chamar<EstadoBenjamim>('benjamim'),
  ligarBenjamim: () => post<EstadoBenjamim>('benjamim/ligar'),
  briefing: (slug: string, agente: string, objetivo: string) =>
    chamar<{ agente: string; nome: string; pasta: string; saida: string; prompt: string; leitura_extra: string[] }>(
      `video/${encodeURIComponent(slug)}/briefing?agente=${encodeURIComponent(agente)}&objetivo=${encodeURIComponent(objetivo)}`),
  concluido: (slug: string, agente: string, arquivo: string) =>
    post<{ marcados: number }>(`video/${encodeURIComponent(slug)}/concluido`, { agente, arquivo }),
  slides: (slug: string) => post<{ gerados: string[] }>(`video/${encodeURIComponent(slug)}/slides`),
  nomes: (slug: string, nomes: Record<string, string>) => post<{ nomes: Record<string, string> }>(`video/${encodeURIComponent(slug)}/nomes`, { nomes }),
  corrigir: (slug: string, errado: string, certo: string, guardar: boolean) =>
    post<unknown>(`video/${encodeURIComponent(slug)}/corrigir`, { errado, certo, guardar }),
  comando: (linha: string) => post<{ codigo: number; saida: string }>('comando', { linha }),
  async enviarArquivo(arquivo: File): Promise<string> {
    const r = await fetch(`/api/upload?nome=${encodeURIComponent(arquivo.name)}`, {
      method: 'POST', body: arquivo, headers: { 'X-Natty-Token': TOKEN },
    })
    const dados = (await r.json().catch(() => ({}))) as { caminho?: string; erro?: string }
    if (!r.ok || !dados.caminho) throw new ErroApi(dados.erro ?? 'Não consegui enviar o arquivo.', r.status)
    return dados.caminho
  },
  urlArquivo: (slug: string, nome: string) => `/api/arquivo/${encodeURIComponent(slug)}/${encodeURIComponent(nome)}?t=${TOKEN}`,
  urlFrame: (slug: string, nome: string) => `/api/video/${encodeURIComponent(slug)}/frame/${encodeURIComponent(nome)}?t=${TOKEN}`,
  urlExportar: (slug: string, formato: string) => `/api/exportar/${encodeURIComponent(slug)}/${formato}?t=${TOKEN}`,
}

/** Eventos da fila (SSE). Devolve a função que fecha a conexão. */
export function assinarEventos(aoTrabalho: (t: Trabalho) => void): () => void {
  const origem = new EventSource(`/api/eventos?t=${TOKEN}`)
  origem.onmessage = (e: MessageEvent<string>) => {
    try {
      const ev = JSON.parse(e.data) as { tipo: string; trabalho?: Trabalho }
      if (ev.tipo === 'trabalho' && ev.trabalho) aoTrabalho(ev.trabalho)
    } catch {
      // linha de batimento ou evento que esta tela não usa: segue
    }
  }
  return () => origem.close()
}

export interface EstadoBenjamim { ligado: boolean; url: string; token: string; agentes: { id: string; label: string }[]; erro: string }
