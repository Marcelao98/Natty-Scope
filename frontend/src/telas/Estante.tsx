import { useEffect, useId, useState } from 'react'
import { api } from '../api'
import { pedirAgentes } from '../benjamim/pedir'
import { IDIOMAS } from '../captura'
import { useNatty } from '../natty'
import type { Take } from '../takes'
import type { Achado, AgenteInfo } from '../tipos'
import { ms } from '../util'

function Arte({ take, semente }: { take: Take; semente: number }) {
  if (take.tipo === 'voz') {
    return <div className="arte"><div className="ondas">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ height: `${10 + Math.abs(Math.sin(i * 0.6 + semente * 7) * Math.cos(i * 0.21)) * 80}%` }} />)}</div></div>
  }
  if (take.tipo === 'aula') {
    return <div className="arte"><div className="tit">{take.nome.split(' ')[0]}</div><div className="jan" style={{ top: '36%' }}><i style={{ top: '18%', width: '60%' }} /><i style={{ top: '34%', width: '44%' }} /><i style={{ top: '50%', width: '52%' }} /></div></div>
  }
  return (
    <div className="arte"><div className="jan"><b /><i style={{ top: '24%', width: `${30 + semente * 6}%` }} /><i style={{ top: '36%', width: '34%' }} /><i style={{ top: '48%', width: '46%' }} /><i style={{ top: '60%', width: '28%' }} /><em /></div></div>
  )
}

const revelado = (t: Take) => (t.estado === 'revelando' ? t.pct / 100 : t.estado === 'erro' ? 0.35 : t.estado === 'esperando' ? 0.05 : 1)

function Bobina({ take, i, selecionada, marcada, aoClicar }: { take: Take; i: number; selecionada: boolean; marcada: boolean; aoClicar: () => void }) {
  const id = useId().replace(/:/g, '')
  const andando = take.estado === 'revelando' || take.estado === 'esperando'
  return (
    <div className={`bobina${andando ? ' rev' : ''}${marcada ? ' cmp' : ''}`} aria-selected={selecionada} onClick={aoClicar} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') aoClicar() }}>
      <svg viewBox="0 0 160 160">
        <defs><linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--m4)' }} /><stop offset=".5" style={{ stopColor: 'var(--m2)' }} /><stop offset="1" style={{ stopColor: 'var(--m1)' }} /></linearGradient></defs>
        <g className="giro">
          <circle cx="80" cy="80" r="70" fill={`url(#bg${id})`} stroke="rgba(0,0,0,.55)" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={(80 + 52 * Math.cos(k * 1.0472)).toFixed(1)} cy={(80 + 52 * Math.sin(k * 1.0472)).toFixed(1)} r="11" style={{ fill: 'var(--esmalte)' }} />)}
        </g>
        <circle cx="80" cy="80" r="36" fill="#0a0806" stroke={`url(#bg${id})`} strokeWidth="5" />
        {take.estado === 'revelando' && <circle cx="80" cy="80" r="76" fill="none" style={{ stroke: 'var(--video)', filter: 'drop-shadow(0 0 4px var(--video))' }} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${((take.pct / 100) * 477).toFixed(0)} 477`} transform="rotate(-90 80 80)" />}
      </svg>
      <div className="olho"><div className="rev-blur" style={{ ['--rev' as string]: revelado(take), width: '100%', height: '100%' }}><Arte take={take} semente={i + 2} /></div></div>
      <div className="placa-n metal gravado">{take.nome}<small>{take.estado === 'revelando' ? `${take.etapa || 'REVELANDO'} ${take.pct}%`.toUpperCase() : take.estado === 'esperando' ? 'NA FILA' : take.estado === 'erro' ? 'FALHOU' : take.duracao}</small></div>
    </div>
  )
}

interface Props {
  takes: Take[]
  abrir: (slug: string, segundo?: number) => void
  atualizar: () => void
  videosProntos: number
}

export function Estante({ takes, abrir, atualizar, videosProntos }: Props) {
  const { falar } = useNatty()
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [achados, setAchados] = useState<Achado[] | null>(null)
  const [saida, setSaida] = useState<string | null>(null)
  const [comparando, setComparando] = useState(false)
  const [marcadas, setMarcadas] = useState<string[]>([])
  const [menu, setMenu] = useState(false)
  const [agentes, setAgentes] = useState<AgenteInfo[]>([])
  const [idioma, setIdioma] = useState('en')

  const take = takes.find((t) => t.chave === escolhida) ?? takes[0]

  useEffect(() => {
    const termo = q.trim()
    if (termo.length < 3) { setAchados(null); return }
    const t = setTimeout(() => { api.buscar(termo).then(setAchados).catch(() => setAchados([])) }, 300)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => { if (menu && !agentes.length) api.agentes().then((a) => setAgentes(a.lista)).catch(() => setAgentes([])) }, [menu, agentes.length])

  const clicar = (t: Take) => {
    if (!comparando) { setEscolhida(t.chave); setMenu(false); return }
    if (!t.slug) return
    setMarcadas((m) => (m.includes(t.chave) ? m.filter((x) => x !== t.chave) : [...m, t.chave].slice(-2)))
  }

  const perguntar = async () => {
    const pergunta = q.trim()
    if (pergunta.length < 3) { falar('parada', 'Escreva a pergunta na busca, mestre.'); return }
    falar('pensando', 'Separando os trechos que falam disso.')
    try {
      const r = await api.comando(`perguntar ${JSON.stringify(pergunta)}`)
      setSaida(r.saida.trim() || 'Não achei nada no que eu ouvi.')
      falar('parada', 'Separei os trechos. Quem responde é o agente Consulta, pelo Claude Code.')
    } catch (e) { setSaida(String(e)) }
  }

  const pedir = async (agente: AgenteInfo) => {
    if (!take?.slug) return
    try {
      const objetivo = agente.id === 'tradutor' ? `traduzir para ${IDIOMAS.find(([c]) => c === idioma)?.[1] ?? idioma}` : ''
      falar('pensando', `Chamando o ${agente.nome}, mestre.`)
      const r = await pedirAgentes(take.slug, [agente.id], objetivo)
      falar('parada', `Pronto, mestre: ${r.mensagem}.`)
      setMenu(false)
      atualizar()
    } catch (e) { falar('parada', `Não consegui pedir: ${e instanceof Error ? e.message : String(e)}`) }
  }

  const duas = marcadas.map((c) => takes.find((t) => t.chave === c)).filter((t): t is Take => !!t)
  const pedidoComparar = duas.length === 2 ? `Compare os vídeos "${duas[0].nome}" e "${duas[1].nome}" com o agente Comparador: pastas transcricoes/${duas[0].slug} e transcricoes/${duas[1].slug}.` : ''

  return (
    <div className="estante">
      {take ? (
        <div className="projecao">
          <div className="moldura metal"><div className="dentro"><div className="rev-blur" style={{ ['--rev' as string]: revelado(take), width: '100%', height: '100%' }}><Arte take={take} semente={2} /></div></div><i className="reb a" /><i className="reb b" /><i className="reb c" /><i className="reb d" /></div>
          <div>
            <h2>{take.nome}</h2>
            <div className="meta">{take.duracao} · {take.tipo === 'tela' ? 'COM TELA' : take.tipo === 'aula' ? 'VÍDEO' : 'SÓ ÁUDIO'}</div>
            <div className="selos">
              {take.estado === 'revelando' && <span className="selo v">{(take.etapa || 'REVELANDO').toUpperCase()} {take.pct}%</span>}
              {take.estado === 'esperando' && <span className="selo">NA FILA</span>}
              {take.estado === 'erro' && <span className="selo e">{take.erro ?? 'Falhou.'}</span>}
              {take.estado === 'pronto' && (take.selos.length ? take.selos.map((s) => <span key={s.nome} className={`selo${s.tela ? ' v' : ''}`}>{s.nome.toUpperCase()}</span>) : <span className="selo" style={{ opacity: 0.6 }}>SÓ TRANSCRIÇÃO</span>)}
            </div>
            <div className="botoes">
              {take.estado === 'pronto' && take.slug && <button className="plaquinha metal gravado" onClick={() => abrir(take.slug!)}>Abrir na mesa</button>}
              {take.estado === 'pronto' && <button className="plaquinha oco gravado" onClick={() => setMenu((m) => !m)}>Pedir à Natty…</button>}
              {take.estado === 'erro' && take.trabalho && <button className="plaquinha metal gravado" onClick={() => { void api.repetir(take.trabalho!).then(atualizar) }}>Tentar de novo</button>}
              {(take.estado === 'revelando' || take.estado === 'esperando') && take.trabalho && <button className="plaquinha oco gravado" onClick={() => { void api.cancelar(take.trabalho!).then(atualizar) }}>Cancelar</button>}
            </div>
            {menu && (
              <div className="menu-agentes">
                {agentes.map((a) => <button key={a.id} className="chip2" onClick={() => void pedir(a)} title={a.faz}>{a.nome}</button>)}
                <select aria-label="Idioma da tradução" value={idioma} onChange={(e) => setIdioma(e.target.value)}>{IDIOMAS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="vazia"><h2>A estante está vazia.</h2><p>Grave algo ou cole um link na aba Captar, e eu vou revelando aqui.</p></div>
      )}

      <div className="busca"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="BUSCAR OU PERGUNTAR…  margem, prazo, cliente" aria-label="Buscar" /></div>
      <div className="ferram">
        <button className="chip2" onClick={() => void perguntar()}>PERGUNTAR À NATTY</button>
        <button className="chip2" aria-pressed={comparando} onClick={() => { setComparando((c) => !c); setMarcadas([]) }} disabled={videosProntos < 2}>COMPARAR DOIS</button>
      </div>
      {saida && <div className="resposta"><small>OS TRECHOS QUE FALAM DISSO</small><pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{saida}</pre></div>}
      {achados && (
        <div className="achados">
          {achados.length ? achados.map((a, i) => (
            <div key={i} className="achado" onClick={() => abrir(a.pasta, a.inicio_s ?? 0)}>
              <span className="onde">{a.titulo.slice(0, 18)} · {a.inicio_s != null ? ms(a.inicio_s) : '—'}</span><span>{a.trecho}</span>
            </div>
          )) : <div className="achado"><span className="onde">—</span><span>Não achei isso em nada que eu ouvi.</span></div>}
        </div>
      )}
      {comparando && (
        <div className="cmp-bar">
          {duas.length < 2 ? `Escolha ${2 - duas.length} bobina${duas.length < 1 ? 's' : ''} para comparar.` : (
            <><b>{duas[0].nome}</b> × <b>{duas[1].nome}</b>
              <button className="plaquinha metal gravado" style={{ padding: '6px 14px' }} onClick={() => { void navigator.clipboard?.writeText(pedidoComparar); falar('pensando', 'Copiei o pedido. Cole no Claude Code que eu chamo o Comparador.') }}>Copiar o pedido</button></>
          )}
        </div>
      )}
      <div className="prateleira">
        {takes.map((t, i) => <Bobina key={t.chave} take={t} i={i} selecionada={take?.chave === t.chave} marcada={marcadas.includes(t.chave)} aoClicar={() => clicar(t)} />)}
      </div>
    </div>
  )
}
