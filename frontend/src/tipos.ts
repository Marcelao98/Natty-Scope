export type Fonte = 'MIC' | 'PC' | 'TELA' | 'LINK' | 'ARQ'
export type Vista = 'boas' | 'captar' | 'estante' | 'mesa'
export type EstadoNatty = 'parada' | 'ouvindo' | 'vendo' | 'pensando'

export interface Trabalho {
  id: string
  entrada: string
  estado: 'esperando' | 'rodando' | 'pronto' | 'erro' | 'cancelado'
  progresso: number | null
  etapa: string | null
  pasta: string | null
  erro: string | null
  criado: number
  inicio: number | null
  fim: number | null
  pista: 'transcricao' | 'agentes'
}

export interface Video {
  slug: string
  titulo: string
  tipo: string
  duracao_s: number | null
  origem: string | null
  duvidosos: number
  glossario: number
  gerados: string[]
}

export interface Paragrafo {
  inicio_s: number | null
  horario: string
  texto: string
  duvidoso: boolean
  trechos: string[]
}

export interface Detalhe {
  slug: string
  fonte: Record<string, unknown>
  cabecalho: Record<string, unknown>
  paragrafos: Paragrafo[]
  falantes: { pessoas?: { pessoa: string }[]; turnos?: { inicio: number; fim: number; pessoa: string }[] } | null
  nomes: Record<string, string>
  gerados: string[]
  tem_visual: boolean
}

export interface TelaVisual {
  inicio: number
  fim: number
  texto: string
  frame: string | null
}

export interface Achado {
  pasta: string
  titulo: string
  inicio_s: number | null
  horario: string
  trecho: string
  link: string | null
}

export interface Gravacao {
  estado: 'parada' | 'gravando' | 'parando' | 'erro' | string
  tela: boolean
  decorrido: number
  niveis: Record<string, number>
  log: string[]
  pasta: string | null
  erro: string | null
  trabalho: string | null
}

export interface ItemSaude {
  id: string
  nome: string
  ok: boolean
  nivel: 'essencial' | 'opcional' | string
  ajuda: string
}

export interface AgenteInfo {
  id: string
  nome: string
  faz: string
}
