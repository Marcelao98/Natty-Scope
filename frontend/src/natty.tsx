import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { EstadoNatty } from './tipos'

interface Voz {
  estado: EstadoNatty
  texto: string
  tratamento: string
  falar: (estado: EstadoNatty, texto: string) => void
  setTratamento: (t: string) => void
}

const Contexto = createContext<Voz | null>(null)

/** A voz da Natty: a legenda que aparece embaixo e o estado que muda o brilho da arte. */
export function ProvedorNatty({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoNatty>('parada')
  const [bruto, setBruto] = useState('Máquina pronta, mestre.')
  const [tratamento, setTratamento] = useState(() => {
    try {
      return localStorage.getItem('nattyscope-tratamento') || 'mestre'
    } catch {
      return 'mestre'
    }
  })

  const falar = useCallback((e: EstadoNatty, t: string) => {
    setEstado(e)
    setBruto(t)
  }, [])

  const mudar = useCallback((t: string) => {
    setTratamento(t)
    try {
      localStorage.setItem('nattyscope-tratamento', t)
    } catch {
      // sem armazenamento: vale só agora
    }
  }, [])

  const valor = useMemo<Voz>(
    () => ({ estado, texto: bruto.replace(/mestre/g, tratamento), tratamento, falar, setTratamento: mudar }),
    [estado, bruto, tratamento, falar, mudar],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useNatty(): Voz {
  const v = useContext(Contexto)
  if (!v) throw new Error('useNatty fora do ProvedorNatty')
  return v
}
