import { useEffect, useRef } from 'react'
import { css, limitar, ms } from '../util'

export interface Fala { inicio: number; fim: number; pessoa: number; duvida: boolean }
export interface MarcaTela { t: number; titulo: string }

interface Props {
  duracao: number
  pos: number
  janela: number
  falas: Fala[]
  telas: MarcaTela[]
  pessoas: number
  selIn: number | null
  selOut: number | null
  marcas: number[]
  onPos: (s: number) => void
}

const ALTURA = 288
const PINTA = ['--audio', '#F5B8D9', '--video']

/**
 * A fita: o cabeçote fica parado no centro e a fita corre por baixo. No alto, a visão geral da gravação inteira.
 * Arrastar a fita (ou clicar na visão geral) muda a posição.
 */
export function Fita({ duracao, pos, janela, falas, telas, pessoas, selIn, selOut, marcas, onPos }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const arrasto = useRef<{ tipo: 'mini' | 'fita'; x: number; p: number } | null>(null)
  const propriedades = useRef({ duracao, pos, janela, falas, telas, pessoas, selIn, selOut, marcas })
  propriedades.current = { duracao, pos, janela, falas, telas, pessoas, selIn, selOut, marcas }

  const desenhar = () => {
    const cv = tela.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const { duracao: DUR, pos: p, janela: span, falas: fs, telas: ts, pessoas: n, selIn: si, selOut: so, marcas: mk } = propriedades.current
    const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, W = r.width
    if (!W || DUR <= 0) return
    cv.width = W * d; cv.height = ALTURA * d
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, ALTURA)
    const pps = W / span, X = (s: number) => W / 2 + (s - p) * pps
    const acc = css('--acc'), video = css('--video'), rec = css('--rec')
    const cor = (i: number) => { const c = PINTA[Math.min(i, 2)]; return c.startsWith('--') ? css(c) : c }
    const lanes: [string, number, number][] = [['TELA', 62, 42]]
    for (let i = 0; i < Math.max(1, Math.min(3, n)); i++) lanes.push([`PESSOA ${i + 1}`, 112 + i * 34, 30])
    lanes.push(['DÚVIDA', 214, 14], ['PRINTS', 232, 16])
    ctx.font = '10px ui-monospace, monospace'; ctx.textBaseline = 'middle'

    // visão geral (a gravação inteira)
    ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, 0, W, 24)
    fs.forEach((f) => { ctx.fillStyle = cor(f.pessoa); ctx.globalAlpha = 0.75; ctx.fillRect((f.inicio / DUR) * W, 4 + Math.min(f.pessoa, 2) * 6, Math.max(2, ((f.fim - f.inicio) / DUR) * W), 4); ctx.globalAlpha = 1 })
    ts.forEach((t) => { ctx.fillStyle = video; ctx.fillRect((t.t / DUR) * W, 0, 1.5, 24) })
    if (si != null && so != null) { ctx.fillStyle = acc; ctx.globalAlpha = 0.3; ctx.fillRect((si / DUR) * W, 0, ((so - si) / DUR) * W, 24); ctx.globalAlpha = 1 }
    ctx.strokeStyle = acc; ctx.lineWidth = 1.5
    ctx.strokeRect(Math.max(0, (p - span / 2) / DUR * W) + 0.5, 1.5, Math.min(W, (span / DUR) * W), 21)

    // a fita magnética
    ctx.fillStyle = '#17110b'; ctx.fillRect(0, 30, W, ALTURA - 30)
    ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, 30, W, 2); ctx.fillRect(0, ALTURA - 3, W, 2)
    const sp = 22, off = (-p * pps) % sp
    ctx.fillStyle = '#05040a'
    for (let x = off - sp; x < W; x += sp) { ctx.beginPath(); ctx.roundRect(x, 36, 9, 6, 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(x, ALTURA - 14, 9, 6, 2); ctx.fill() }

    // régua
    const passo = span > 900 ? 120 : span > 400 ? 60 : span > 150 ? 30 : 10
    for (let s = Math.ceil((p - span / 2) / passo) * passo; s <= p + span / 2; s += passo) {
      if (s < 0 || s > DUR) continue
      const x = X(s); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, 46, 1, 8); ctx.fillStyle = '#b9a97f'; ctx.fillText(ms(s), x + 4, 50)
    }
    lanes.forEach(([, y, h]) => { ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(0, y, W, h) })

    if (si != null && so != null) { ctx.fillStyle = acc; ctx.globalAlpha = 0.14; ctx.fillRect(X(si), 30, X(so) - X(si), ALTURA - 30); ctx.globalAlpha = 1; ctx.fillRect(X(si), 30, 2, ALTURA - 30); ctx.fillRect(X(so) - 2, 30, 2, ALTURA - 30) }

    // telas
    ts.forEach((t, i) => {
      const a = X(t.t), b = X(i + 1 < ts.length ? ts[i + 1].t : DUR)
      if (b < 0 || a > W) return
      const x = Math.max(0, a)
      ctx.fillStyle = 'rgba(159,220,245,.12)'; ctx.fillRect(x, 62, b - x - 2, 42)
      ctx.strokeStyle = video; ctx.globalAlpha = 0.6; ctx.strokeRect(x + 0.5, 62.5, b - x - 3, 41); ctx.globalAlpha = 1
      if (b - x > 80) { ctx.fillStyle = video; ctx.fillText(t.titulo.slice(0, 28), x + 7, 74) }
    })

    // falas (a "onda" é desenhada, não é o áudio: ele é apagado depois de transcrever)
    fs.forEach((f) => {
      const lane = lanes[1 + Math.min(f.pessoa, Math.max(0, Math.min(3, n) - 1))]
      if (!lane) return
      const y = lane[1], a = X(f.inicio), b = X(f.fim)
      if (b < 0 || a > W) return
      ctx.fillStyle = cor(f.pessoa); ctx.globalAlpha = 0.92
      for (let x = Math.max(0, a); x < Math.min(W, b); x += 3) {
        const t = p + (x - W / 2) / pps, h = 3 + 22 * Math.abs(Math.sin(t * 1.7 + f.pessoa) * Math.cos(t * 0.63))
        ctx.fillRect(x, y + 15 - h / 2, 2, h)
      }
      ctx.globalAlpha = 1
      if (f.duvida) { ctx.fillStyle = rec; const dx = X(f.inicio); if (dx > 0 && dx < W) ctx.fillRect(dx - 3, 216, 6, 10) }
    })
    mk.forEach((m) => { const x = X(m); if (x < 0 || x > W) return; ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(x, 234); ctx.lineTo(x + 6, 242); ctx.lineTo(x, 250); ctx.lineTo(x - 6, 242); ctx.fill() })
    lanes.forEach(([nome, y, h]) => { ctx.fillStyle = 'rgba(11,8,6,.82)'; ctx.fillRect(0, y, 66, h); ctx.fillStyle = '#9a8c6e'; ctx.fillText(nome, 8, y + h / 2) })

    // cabeçote (fixo no centro)
    const hx = W / 2, g = ctx.createLinearGradient(hx - 9, 0, hx + 9, 0)
    g.addColorStop(0, css('--m1')); g.addColorStop(0.4, css('--m4')); g.addColorStop(0.7, css('--m2')); g.addColorStop(1, css('--m1'))
    ctx.fillStyle = g; ctx.fillRect(hx - 9, 26, 18, ALTURA - 26)
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(hx - 1, 26, 2, ALTURA - 26)
    ctx.shadowColor = acc; ctx.shadowBlur = 14; ctx.fillStyle = acc; ctx.fillRect(hx - 1, 30, 2, ALTURA - 36); ctx.shadowBlur = 0
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx - 16, 24); ctx.lineTo(hx + 16, 24); ctx.lineTo(hx + 9, 36); ctx.lineTo(hx - 9, 36); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.textAlign = 'right'
    ctx.fillText('arraste a fita · I/O marca o trecho · espaço toca', W - 10, ALTURA - 22); ctx.textAlign = 'left'
  }

  useEffect(desenhar)
  useEffect(() => {
    window.addEventListener('resize', desenhar)
    return () => window.removeEventListener('resize', desenhar)
  }, [])

  const descer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = e.currentTarget, r = cv.getBoundingClientRect(), y = e.clientY - r.top
    cv.setPointerCapture(e.pointerId)
    if (y < 26) { arrasto.current = { tipo: 'mini', x: 0, p: 0 }; onPos(limitar((e.clientX - r.left) / r.width, 0, 1) * duracao) }
    else arrasto.current = { tipo: 'fita', x: e.clientX, p: pos }
  }
  const mover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = arrasto.current
    if (!a) return
    const r = e.currentTarget.getBoundingClientRect()
    if (a.tipo === 'mini') onPos(limitar((e.clientX - r.left) / r.width, 0, 1) * duracao)
    else onPos(limitar(a.p - (e.clientX - a.x) / (r.width / janela), 0, duracao))
  }

  return <canvas ref={tela} onPointerDown={descer} onPointerMove={mover} onPointerUp={() => { arrasto.current = null }} aria-label="Linha do tempo" />
}
