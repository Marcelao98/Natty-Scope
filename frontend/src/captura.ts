import type { Fonte } from './tipos'

export const FONTES: { id: Fonte; nome: string; icone: string; angulo: number }[] = [
  { id: 'MIC', nome: 'MIC', icone: '🎤', angulo: -64 },
  { id: 'PC', nome: 'PC', icone: '🔊', angulo: -32 },
  { id: 'TELA', nome: 'TELA', icone: '🖥', angulo: 0 },
  { id: 'LINK', nome: 'LINK', icone: '🔗', angulo: 32 },
  { id: 'ARQ', nome: 'ARQUIVO', icone: '📁', angulo: 64 },
]

/** O que a pessoa quer no fim. A origem (de onde vem) é outra pergunta: aqui só há dica de qual costuma servir. */
export interface Finalidade {
  id: string
  icone: string
  nome: string
  fontes: Fonte[]
  chaves: string[]
  ouco: string[]
  fala: string
}

export const FINALIDADES: Finalidade[] = [
  { id: 'reuniao', icone: '👥', nome: 'Reunião', fontes: ['MIC', 'PC', 'ARQ'], chaves: ['pontos', 'ata'], ouco: ['falantes'], fala: 'Vou separar quem falou e preparar a ata.' },
  { id: 'aula', icone: '🎓', nome: 'Aula', fontes: ['LINK', 'ARQ', 'TELA'], chaves: ['pontos', 'didatico', 'cartas'], ouco: ['legendayt', 'ocr'], fala: 'Vou ouvir, ler os slides e montar o estudo.' },
  { id: 'teste', icone: '🪲', nome: 'Testar programa', fontes: ['TELA'], chaves: ['laudo', 'slides'], ouco: ['ocr'], fala: 'Vou procurar os bugs no que a tela mostrar.' },
  { id: 'entrevista', icone: '🎙', nome: 'Entrevista', fontes: ['PC', 'MIC', 'ARQ'], chaves: ['pontos', 'ata'], ouco: ['falantes'], fala: 'Vou separar as vozes e anotar o que cada um disse.' },
  { id: 'apresentar', icone: '🎞', nome: 'Apresentação', fontes: ['TELA', 'ARQ'], chaves: ['apres', 'slides'], ouco: ['ocr'], fala: 'Vou transformar o que for mostrado numa apresentação.' },
  { id: 'legendar', icone: '💬', nome: 'Legendar', fontes: ['ARQ', 'LINK'], chaves: ['legenda'], ouco: [], fala: 'Vou legendar e traduzir, linha por linha.' },
  { id: 'livre', icone: '✎', nome: 'Só transcrever', fontes: ['MIC', 'PC', 'TELA', 'LINK', 'ARQ'], chaves: [], ouco: [], fala: 'Só a transcrição, com horário.' },
]

export const CHAVES: { id: string; nome: string }[] = [
  { id: 'pontos', nome: 'Pontos-chave' },
  { id: 'didatico', nome: 'Explicação didática' },
  { id: 'ata', nome: 'Ata' },
  { id: 'cartas', nome: 'Flashcards' },
  { id: 'slides', nome: 'Slides com prints' },
  { id: 'apres', nome: 'Apresentação' },
  { id: 'laudo', nome: 'Laudo de bugs' },
  { id: 'legenda', nome: 'Legenda traduzida' },
]

export const OUCO: { id: string; nome: string }[] = [
  { id: 'falantes', nome: 'Separar quem falou' },
  { id: 'ocr', nome: 'Ler a tela (OCR)' },
  { id: 'legendayt', nome: 'Legenda do vídeo primeiro' },
]

/** Cada chave de "depois de revelar" que é feita por um agente. */
export const AGENTE_DA_CHAVE: Record<string, string> = {
  pontos: 'escrivao', didatico: 'preceptor', ata: 'secretario', cartas: 'cartas', laudo: 'perito', apres: 'apresentador', legenda: 'tradutor',
}

export const IDIOMAS = [['en', 'inglês'], ['es', 'espanhol'], ['fr', 'francês'], ['de', 'alemão'], ['it', 'italiano'], ['pt', 'português']] as const

export interface Escolhas {
  fonte: Fonte
  finalidade: string | null
  chaves: ReadonlySet<string>
  ouco: ReadonlySet<string>
  idioma: string
}

/** As escolhas da tela viram as opções que o servidor entende (`POST /api/trabalhos` e `POST /api/gravacao`). */
export function opcoesDe(e: Escolhas): Record<string, unknown> {
  const agentes = Object.entries(AGENTE_DA_CHAVE).filter(([chave]) => e.chaves.has(chave)).map(([, agente]) => agente)
  const quer = e.ouco.has('ocr') || e.chaves.has('slides') || e.chaves.has('laudo') || e.chaves.has('apres')
  const nomeFin = FINALIDADES.find((f) => f.id === e.finalidade)?.nome
  const objetivo = [nomeFin, e.chaves.has('legenda') ? `traduzir para ${IDIOMAS.find(([c]) => c === e.idioma)?.[1] ?? e.idioma}` : ''].filter(Boolean).join(' · ')
  const o: Record<string, unknown> = {
    texto: e.ouco.has('legendayt') && e.fonte === 'LINK' ? 'legenda' : 'whisper',
    visual: quer ? (e.fonte === 'TELA' ? 'app' : 'aula') : 'nenhum',
    falantes: e.ouco.has('falantes') ? 'auto' : 'nao',
  }
  if (agentes.length) o.agentes = agentes
  if (objetivo) o.objetivo = objetivo
  if (e.chaves.has('slides')) o.slides = true
  if (e.chaves.has('apres')) o.formatos = ['pptx', 'pdf', 'html']
  return o
}

/** O corpo de `POST /api/gravacao` para cada origem que se grava ao vivo. */
export function pedidoDeGravacao(fonte: Fonte): { microfone?: boolean; tela?: boolean } {
  if (fonte === 'MIC') return { microfone: true }
  if (fonte === 'TELA') return { tela: true, microfone: true }
  return {}
}

export function dicaDe(finalidade: Finalidade, fonte: Fonte): string {
  if (finalidade.fontes.includes(fonte)) return ''
  const nomes = finalidade.fontes.map((f) => FONTES.find((x) => x.id === f)?.nome.toLowerCase()).join(' ou ')
  return ` Costuma servir melhor ${nomes}.`
}
