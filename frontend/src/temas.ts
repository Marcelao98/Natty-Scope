export interface Tema { id: string; nome: string; descricao: string; amostra: string }

export const TEMAS: Tema[] = [
  { id: 'natty', nome: 'Natty (escuro)', descricao: 'a paleta dela: preto profundo, dourado, azul-gelo e lilás', amostra: 'conic-gradient(#F2D58F,#010206,#9FDCF5,#C9BDF2,#F2D58F)' },
  { id: 'leica', nome: 'Leica', descricao: 'prata escovada, preto fosco e o ponto vermelho', amostra: 'linear-gradient(135deg,#fff,#8d8e93 50%,#E4002B 51% 70%,#0a0a0b 71%)' },
  { id: 'latao', nome: 'Latão steampunk', descricao: 'latão polido, nixie âmbar, ponteiros e engrenagens', amostra: 'conic-gradient(#fff0b8,#d9b055,#98702a,#fff0b8)' },
  { id: 'patina', nome: 'Cobre e pátina', descricao: 'cobre envelhecido com verdigris e vapor azul-esverdeado', amostra: 'conic-gradient(#f6c19b,#cd8250,#8c5230,#7FE3C8,#f6c19b)' },
  { id: 'perola', nome: 'Pérola', descricao: 'o cabelo dela: pérola, rosa, lilás e azul-claro', amostra: 'conic-gradient(#fff,#ffd3ea,#b6a2ec,#8fd3f0,#fff)' },
  { id: 'sucata', nome: 'Sucata', descricao: 'onde ela foi achada: cobre enferrujado e laranja de fornalha', amostra: 'linear-gradient(135deg,#e8aa74,#b4592a 50%,#3a1d0e 51%)' },
  { id: 'nautilus', nome: 'Nautilus', descricao: 'submarino: aço naval azulado e lâmpadas âmbar', amostra: 'linear-gradient(135deg,#d6eaf4,#8aa2b0 50%,#E8B65A 51% 70%,#1b2933 71%)' },
  { id: 'decor', nome: 'Art déco', descricao: 'ouro, esmeralda e raios de sol dos anos 20', amostra: 'conic-gradient(#fff4c8,#e6c35c,#04120e,#5FE0B0,#fff4c8)' },
  { id: 'daguer', nome: 'Daguerreótipo', descricao: 'prata sobre sépia, como a primeira fotografia (1839)', amostra: 'linear-gradient(135deg,#f6f1e4,#8c8372 55%,#2a2218 56%)' },
  { id: 'polaroid', nome: 'Polaroid', descricao: 'plástico creme, tubos laranja e faixa arco-íris', amostra: 'linear-gradient(135deg,#E8453C 0 25%,#F6A623 25% 50%,#4DB36A 50% 75%,#3AA5D9 75%)' },
  { id: 'super8', nome: 'Super 8', descricao: 'bronze escuro, âmbar e grão de filme caseiro', amostra: 'linear-gradient(135deg,#FFB347,#a8774a 55%,#140C07 56%)' },
  { id: 'noturna', nome: 'Visão noturna', descricao: 'binóculo militar: verde fosforescente e scanlines', amostra: 'radial-gradient(circle,#7CFF6B 0 35%,#010401 36%)' },
  { id: 'vhs', nome: 'VHS', descricao: 'câmera de fita: neon, scanlines e canais deslocados', amostra: 'linear-gradient(135deg,#00F0FF 0 33%,#FF3DCB 33% 66%,#FFE600 66%)' },
]

const CHAVE = 'nattyscope-tema'

export function temaSalvo(): string {
  try {
    const t = localStorage.getItem(CHAVE)
    if (t && TEMAS.some((x) => x.id === t)) return t
  } catch {
    // sem armazenamento (janela privada): fica no padrão
  }
  return 'natty'
}

export function salvarTema(id: string): void {
  document.body.dataset.tema = id
  try {
    localStorage.setItem(CHAVE, id)
  } catch {
    // sem armazenamento: o tema vale só nesta sessão
  }
}
