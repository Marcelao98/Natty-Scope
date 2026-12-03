import { useEffect, useId, useRef } from 'react'
import { limitar } from '../util'

const GA = 52 // meia abertura do arco, em graus

function ponto(r: number, graus: number): [number, number] {
  const t = (graus * Math.PI) / 180
  return [150 + r * Math.sin(t), 178 - r * Math.cos(t)]
}

const num = (n: number) => n.toFixed(1)
const ROTULOS = ['−20', '−10', '−7', '−5', '−3', '0', '+1', '+2', '+3']

interface Props {
  nome: string
  /** 0 a 1; a agulha é uma mola: passa do ponto e volta. */
  nivel: number
}

/** Ponteiro de VU analógico. As cores vêm das variáveis do tema, então trocar de tema não pede nada daqui. */
export function Ponteiro({ nome, nivel }: Props) {
  const id = useId().replace(/:/g, '')
  const agulha = useRef<SVGGElement>(null)
  const lampada = useRef<SVGCircleElement>(null)
  const alvo = useRef(0)
  alvo.current = nivel

  useEffect(() => {
    let ang = 0
    let vel = 0
    let ultimoPico = -1e9
    let quadro = 0
    const passo = (ts: number) => {
      vel += (alvo.current - ang) * 0.2
      vel *= 0.72
      ang += vel
      agulha.current?.setAttribute('transform', `rotate(${(-GA + limitar(ang, 0, 1.08) * 2 * GA).toFixed(2)} 150 178)`)
      if (alvo.current > 0.9) ultimoPico = ts
      lampada.current?.classList.toggle('on', ts - ultimoPico < 500)
      quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [])

  const a = (fr: number) => -GA + fr * 2 * GA
  const [rx1, ry1] = ponto(128, a(0.78))
  const [rx2, ry2] = ponto(128, a(1))
  const [rx3, ry3] = ponto(112, a(1))
  const [rx4, ry4] = ponto(112, a(0.78))
  const [sx, sy] = ponto(128, -GA)
  const [ex, ey] = ponto(128, GA)
  const grad = `url(#vg${id})`
  const stop = (cor: string, off: number, op?: number) => <stop offset={off} style={{ stopColor: cor }} stopOpacity={op} />

  return (
    <div className="ponteiro">
      <svg viewBox="0 0 300 200" role="img" aria-label={`Medidor ${nome}`}>
        <defs>
          <linearGradient id={`vg${id}`} x1="0" y1="0" x2="1" y2="1">{stop('var(--m4)', 0)}{stop('var(--m2)', 0.45)}{stop('var(--m1)', 1)}</linearGradient>
          <linearGradient id={`vv${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <rect x="3" y="3" width="294" height="194" rx="16" fill={grad} stroke="rgba(0,0,0,.55)" strokeWidth="2" />
        <rect x="15" y="15" width="270" height="170" rx="8" style={{ fill: 'var(--mostrador)' }} stroke="rgba(0,0,0,.65)" strokeWidth="3" />
        <path d={`M${num(rx1)} ${num(ry1)}A128 128 0 0 1 ${num(rx2)} ${num(ry2)}L${num(rx3)} ${num(ry3)}A112 112 0 0 0 ${num(rx4)} ${num(ry4)}Z`} style={{ fill: 'var(--rec)' }} opacity=".85" />
        <path d={`M${num(sx)} ${num(sy)}A128 128 0 0 1 ${num(ex)} ${num(ey)}`} fill="none" style={{ stroke: 'var(--tinta)' }} strokeWidth="2" />
        {Array.from({ length: 41 }, (_, k) => {
          const maior = k % 5 === 0
          const [x1, y1] = ponto(128, a(k / 40))
          const [x2, y2] = ponto(128 - (maior ? 14 : 7), a(k / 40))
          return <line key={k} x1={num(x1)} y1={num(y1)} x2={num(x2)} y2={num(y2)} style={{ stroke: 'var(--tinta)' }} strokeWidth={maior ? 2 : 1} />
        })}
        {ROTULOS.map((l, k) => {
          const [x, y] = ponto(98, a(k / 8))
          return <text key={l} x={num(x)} y={num(y)} fontSize="11" fontWeight="700" style={{ fill: 'var(--tinta)' }} textAnchor="middle" dominantBaseline="middle" fontFamily="Georgia,serif">{l}</text>
        })}
        <text x="150" y="146" fontSize={nome.length > 3 ? 17 : 24} fontWeight="700" textAnchor="middle" style={{ fill: 'var(--tinta)' }} fontFamily="Georgia,serif" letterSpacing="3">{nome}</text>
        <text x="150" y="162" fontSize="9" textAnchor="middle" style={{ fill: 'var(--tinta)' }} fontFamily="Georgia,serif" letterSpacing="2">V U</text>
        <circle ref={lampada} cx="262" cy="36" r="7" className="pico-lamp" stroke="rgba(0,0,0,.6)" strokeWidth="2" />
        <text x="262" y="54" fontSize="7" textAnchor="middle" style={{ fill: 'var(--tinta)' }} fontFamily="Georgia,serif" letterSpacing="1">PICO</text>
        <g ref={agulha} className="agulha-g" transform={`rotate(${-GA} 150 178)`}>
          <line x1="150" y1="190" x2="150" y2="50" style={{ stroke: 'var(--agulha)' }} strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <circle cx="150" cy="178" r="11" fill={grad} stroke="rgba(0,0,0,.6)" strokeWidth="2" />
        <circle cx="150" cy="178" r="3" fill="#111" />
        <rect x="15" y="15" width="270" height="170" rx="8" fill={`url(#vv${id})`} />
        {[[10, 10], [290, 10], [10, 190], [290, 190]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="4.5" style={{ fill: 'var(--m4)' }} stroke="rgba(0,0,0,.7)" />
            <line x1={x - 3} y1={y + 1} x2={x + 3} y2={y - 1} stroke="rgba(0,0,0,.6)" />
          </g>
        ))}
      </svg>
    </div>
  )
}
