import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, assinarEventos } from './api'
import { ProvedorNatty, useNatty } from './natty'
import { salvarTema, temaSalvo } from './temas'
import { takesDe } from './takes'
import { Ajustes } from './telas/Ajustes'
import { Boas } from './telas/Boas'
import { Captar } from './telas/Captar'
import { Estante } from './telas/Estante'
import { Mesa } from './telas/Mesa'
import { NattyFala } from './telas/NattyFala'
import { Topo } from './telas/Topo'
import type { Trabalho, Video, Vista } from './tipos'

const FALA_DA_VISTA: Record<Vista, string> = {
  boas: 'Olá, mestre. Eu sou a Natty. Escolha por onde começar.',
  captar: 'Máquina pronta, mestre.',
  estante: 'Aqui estão os takes que já revelei.',
  mesa: 'Marquei os trechos em que não ouvi direito.',
}

function Casca() {
  const { falar } = useNatty()
  const [vista, setVista] = useState<Vista>('boas')
  const [tema, setTema] = useState(temaSalvo)
  const [ajustes, setAjustes] = useState(false)
  const [raiz, setRaiz] = useState('')
  const [videos, setVideos] = useState<Video[]>([])
  const [trabalhos, setTrabalhos] = useState<Map<string, Trabalho>>(new Map())
  const [aberto, setAberto] = useState<{ slug: string | null; inicio: number }>({ slug: null, inicio: 0 })
  const [semServidor, setSemServidor] = useState('')

  const recarregar = useCallback(() => { api.biblioteca().then(setVideos).catch(() => undefined) }, [])

  useEffect(() => { salvarTema(tema) }, [tema])

  useEffect(() => {
    api.estado().then((e) => { setRaiz(e.raiz); setTrabalhos(new Map(e.trabalhos.map((t) => [t.id, t]))) })
      .catch((e: unknown) => setSemServidor(e instanceof Error ? e.message : String(e)))
    recarregar()
    return assinarEventos((t) => {
      setTrabalhos((antes) => {
        const novo = new Map(antes)
        const velho = antes.get(t.id)
        novo.set(t.id, t)
        if (t.estado === 'pronto' && velho?.estado !== 'pronto') {
          recarregar()
          if (t.pista === 'transcricao') falar('parada', 'Terminei de revelar um take, mestre.')
        }
        if (t.estado === 'erro' && velho?.estado !== 'erro') falar('parada', `Um trabalho falhou: ${t.erro ?? 'veja a estante'}.`)
        return novo
      })
    })
  }, [recarregar, falar])

  const ir = useCallback((v: Vista) => { setVista(v); falar(v === 'mesa' ? 'vendo' : 'parada', FALA_DA_VISTA[v]) }, [falar])
  const abrir = useCallback((slug: string, inicio = 0) => { setAberto({ slug, inicio }); setVista('mesa'); falar('vendo', FALA_DA_VISTA.mesa) }, [falar])

  const lista = useMemo(() => [...trabalhos.values()], [trabalhos])
  const takes = useMemo(() => takesDe(videos, lista), [videos, lista])
  const revelando = lista.filter((t) => t.pista === 'transcricao' && (t.estado === 'rodando' || t.estado === 'esperando')).length

  useEffect(() => { document.body.dataset.vista = vista }, [vista])

  if (semServidor) {
    return <main className="vista ativa"><div className="vazia"><h2>Não consegui falar com a Natty.</h2><p role="alert">{semServidor}</p><p>Abra o endereço completo que o <code>nattyscope ui</code> mostrou no terminal (ele traz o <code>?t=…</code>).</p></div></main>
  }

  return (
    <>
      <Topo vista={vista} ir={ir} tema={tema} mudarTema={setTema} revelando={revelando} abrirAjustes={() => setAjustes(true)} />
      <main className={`vista${vista === 'boas' ? ' ativa' : ''}`}><Boas ir={ir} /></main>
      <main className={`vista${vista === 'captar' ? ' ativa' : ''}`}><Captar raiz={raiz} /></main>
      <main className={`vista${vista === 'estante' ? ' ativa' : ''}`}><Estante takes={takes} abrir={abrir} atualizar={recarregar} videosProntos={videos.length} /></main>
      <main className={`vista${vista === 'mesa' ? ' ativa' : ''}`}>{vista === 'mesa' && <Mesa slug={aberto.slug} inicio={aberto.inicio} voltar={() => ir('estante')} atualizar={recarregar} />}</main>
      <Ajustes aberto={ajustes} fechar={() => setAjustes(false)} raiz={raiz} />
      <NattyFala />
    </>
  )
}

export function App() {
  return <ProvedorNatty><Casca /></ProvedorNatty>
}
