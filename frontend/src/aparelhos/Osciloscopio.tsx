import { useEffect, useRef } from 'react'
import { css } from '../util'

interface Props { nivel: number; ativo: boolean; gravando: boolean }

/** A onda no vidro da escotilha. Mais nível, mais amplitude; parada, só um ruído de fundo. */
export function Osciloscopio({ nivel, ativo, gravando }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const dados = useRef({ nivel, ativo, gravando })
  dados.current = { nivel, ativo, gravando }

  useEffect(() => {
    let fase = 0
    let suave = 0
    let quadro = 0
    const desenhar = () => {
      const cv = tela.current
      const ctx = cv?.getContext('2d')
      if (cv && ctx) {
        const w = cv.clientWidth, h = cv.clientHeight, d = window.devicePixelRatio || 1
        if (w && cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d) }
        ctx.setTransform(d, 0, 0, d, 0, 0)
        ctx.clearRect(0, 0, w, h)
        if (dados.current.ativo && w) {
          suave += (dados.current.nivel - suave) * 0.35
          fase += 0.08 + suave * 0.2
          const cor = css('--audio')
          ctx.lineWidth = 2; ctx.strokeStyle = cor; ctx.shadowColor = cor; ctx.shadowBlur = 8
          ctx.beginPath()
          for (let x = 0; x <= w; x += 3) {
            const k = x / w, env = Math.sin(k * Math.PI)
            const y = h / 2 + Math.sin(k * 14 + fase) * suave * h * 0.26 * env + Math.sin(k * 33 - fase * 1.7) * suave * h * 0.08 * env + (dados.current.gravando ? 0 : (Math.random() - 0.5) * 1.2)
            if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y)
          }
          ctx.stroke()
          ctx.shadowBlur = 0
        }
      }
      quadro = requestAnimationFrame(desenhar)
    }
    quadro = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(quadro)
  }, [])

  return <canvas ref={tela} aria-hidden="true" />
}
