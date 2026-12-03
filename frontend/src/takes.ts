import type { Trabalho, Video } from './tipos'

export interface Selo { nome: string; tela?: boolean }

export interface Take {
  chave: string
  nome: string
  tipo: 'voz' | 'aula' | 'tela'
  estado: 'pronto' | 'revelando' | 'erro' | 'esperando'
  duracao: string
  pct: number
  etapa: string
  selos: Selo[]
  erro?: string
  slug?: string
  trabalho?: string
}

const SELOS: [RegExp, string, boolean?][] = [
  [/^pontos-chave-/, 'Pontos-chave'], [/^didatico-/, 'Explicação'], [/^ata-.*\.md$/, 'Ata'], [/^cartoes-.*\.md$/, 'Flashcards'],
  [/^pericia-/, 'Laudo'], [/^apresentacao-.*\.md$/, 'Apresentação'], [/^slides\./, 'Slides', true], [/^legenda(\.|$)/, 'Legenda'],
]

/** Os nomes dos arquivos que a Natty gerou na pasta viram as etiquetas da bobina. */
export function selosDe(gerados: string[]): Selo[] {
  const feitos: Selo[] = []
  for (const [re, nome, tela] of SELOS) {
    if (gerados.some((g) => re.test(g)) && !feitos.some((s) => s.nome === nome)) feitos.push({ nome, tela })
  }
  return feitos
}

export function duracaoTexto(s: number | null): string {
  if (!s) return '—'
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, seg = Math.floor(s % 60)
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}`
}

export function nomeDaEntrada(entrada: string): string {
  const limpo = entrada.replace(/[?#].*$/, '').replace(/\/+$/, '')
  return decodeURIComponent(limpo.split(/[\\/]/).pop() || entrada).slice(0, 60)
}

/**
 * A estante: primeiro o que ainda está sendo revelado (ou falhou), depois os vídeos prontos.
 * Só a pista da transcrição aparece como bobina; o trabalho dos agentes vira o aviso de um vídeo já pronto.
 */
export function takesDe(videos: Video[], trabalhos: Trabalho[]): Take[] {
  const prontosPorPasta = new Set(videos.map((v) => v.slug))
  const emAndamento: Take[] = trabalhos
    .filter((t) => t.pista === 'transcricao' && (t.estado === 'esperando' || t.estado === 'rodando' || t.estado === 'erro'))
    .sort((a, b) => b.criado - a.criado)
    .map((t) => ({
      chave: `t-${t.id}`, nome: nomeDaEntrada(t.entrada), tipo: /^https?:/i.test(t.entrada) ? 'aula' : 'voz',
      estado: t.estado === 'erro' ? 'erro' : t.estado === 'rodando' ? 'revelando' : 'esperando',
      duracao: '—', pct: Math.round(t.progresso ?? 0), etapa: t.etapa ?? (t.estado === 'esperando' ? 'Na fila' : ''), selos: [], erro: t.erro ?? undefined, trabalho: t.id,
    }))
  const prontos: Take[] = videos.map((v) => {
    const selos = selosDe(v.gerados)
    const tela = selos.some((s) => s.tela) || v.gerados.some((g) => /^pericia-/.test(g))
    return {
      chave: `v-${v.slug}`, nome: v.titulo, slug: v.slug, estado: 'pronto', duracao: duracaoTexto(v.duracao_s), pct: 100, etapa: '',
      tipo: tela ? 'tela' : v.tipo === 'youtube' || v.tipo === 'url' ? 'aula' : 'voz', selos,
    }
  })
  return [...emAndamento.filter((t) => !t.slug || !prontosPorPasta.has(t.slug)), ...prontos]
}
