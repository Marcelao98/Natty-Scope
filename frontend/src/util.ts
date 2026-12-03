/** Segundos -> "hh:mm:ss". */
export function hms(s: number): string {
  s = Math.max(0, Math.floor(s))
  const f = (n: number) => String(n).padStart(2, '0')
  return `${f(Math.floor(s / 3600))}:${f(Math.floor(s / 60) % 60)}:${f(s % 60)}`
}

/** Segundos -> "mm:ss" (a partir de 1 h vira "h:mm:ss"). */
export function ms(s: number): string {
  s = Math.max(0, Math.floor(s))
  if (s >= 3600) return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** Lê uma variável CSS do tema atual (para o que é desenhado em canvas). */
export function css(nome: string): string {
  return getComputedStyle(document.body).getPropertyValue(nome).trim()
}

export function limitar(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v))
}
