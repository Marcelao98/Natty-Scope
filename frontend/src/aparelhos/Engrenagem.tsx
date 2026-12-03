import { useId } from 'react'

function caminho(cx: number, cy: number, ro: number, ri: number, n: number): string {
  let d = ''
  const passo = (2 * Math.PI) / n
  for (let i = 0; i < n; i++) {
    const a = i * passo
    const p = ([[ri, -0.28], [ro, -0.18], [ro, 0.18], [ri, 0.28]] as const).map(([r, o]) => [cx + r * Math.cos(a + o * passo * 1.6), cy + r * Math.sin(a + o * passo * 1.6)])
    d += (i ? 'L' : 'M') + p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')
  }
  return d + 'Z'
}

interface Props { dentes: number; estilo: React.CSSProperties; inverso?: boolean; rodando: boolean }

export function Engrenagem({ dentes, estilo, inverso, rodando }: Props) {
  const id = useId().replace(/:/g, '')
  return (
    <div className={`eng${inverso ? ' inverso' : ''}${rodando ? ' rodando' : ''}`} style={estilo} aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <defs>
          <linearGradient id={`gg${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--m4)' }} /><stop offset=".5" style={{ stopColor: 'var(--m2)' }} /><stop offset="1" style={{ stopColor: 'var(--m1)' }} />
          </linearGradient>
        </defs>
        <path d={caminho(100, 100, 98, 80, dentes)} fill={`url(#gg${id})`} stroke="rgba(0,0,0,.5)" strokeWidth="2" />
        <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(0,0,0,.4)" strokeWidth="3" />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={(100 + 40 * Math.cos(i * 1.2566)).toFixed(1)} cy={(100 + 40 * Math.sin(i * 1.2566)).toFixed(1)} r="13" style={{ fill: 'var(--esmalte)' }} stroke="rgba(0,0,0,.5)" />
        ))}
        <circle cx="100" cy="100" r="14" style={{ fill: 'var(--esmalte)' }} stroke="rgba(255,255,255,.3)" strokeWidth="2" />
      </svg>
    </div>
  )
}
