import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { AGENTE_DA_CHAVE, CHAVES, dicaDe, FINALIDADES, FONTES, IDIOMAS, opcoesDe, OUCO, pedidoDeGravacao } from '../captura'
import { Engrenagem } from '../aparelhos/Engrenagem'
import { Nixie } from '../aparelhos/Nixie'
import { Osciloscopio } from '../aparelhos/Osciloscopio'
import { Ponteiro } from '../aparelhos/Ponteiro'
import { Rebites } from '../aparelhos/Rebites'
import { useNatty } from '../natty'
import type { Fonte, Gravacao } from '../tipos'
import { hms } from '../util'

interface Props { raiz: string }

const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** A máquina: de onde vem, o que fazer, e a alavanca. As escolhas viram as opções do servidor (ver captura.ts). */
export function Captar({ raiz }: Props) {
  const { falar } = useNatty()
  const [fonte, setFonte] = useState<Fonte>('MIC')
  const [finalidade, setFinalidade] = useState<string | null>(null)
  const [chaves, setChaves] = useState<Set<string>>(new Set(['pontos']))
  const [ouco, setOuco] = useState<Set<string>>(new Set())
  const [idioma, setIdioma] = useState('en')
  const [links, setLinks] = useState('')
  const [arquivos, setArquivos] = useState<File[]>([])
  const [grav, setGrav] = useState<Gravacao | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const seletor = useRef<HTMLInputElement>(null)
  const antes = useRef<string>('parada')

  const gravando = grav?.estado === 'gravando' || grav?.estado === 'parando'
  const fin = FINALIDADES.find((f) => f.id === finalidade) ?? null

  const atualizarGravacao = useCallback(async () => {
    try {
      const g = await api.gravacao()
      setGrav(g)
      if (antes.current === 'gravando' && g.estado !== 'gravando' && g.estado !== 'parando') {
        if (g.erro) { falar('parada', `A gravação falhou: ${g.erro}`); setErro(g.erro) }
        else falar('pensando', 'Parou. Estou revelando o take, mestre.')
      }
      antes.current = g.estado
    } catch {
      // servidor ocupado por um instante: tenta de novo no próximo ciclo
    }
  }, [falar])

  useEffect(() => { void atualizarGravacao() }, [atualizarGravacao])
  useEffect(() => {
    if (!gravando) return
    const t = setInterval(() => void atualizarGravacao(), 500)
    return () => clearInterval(t)
  }, [gravando, atualizarGravacao])

  const escolhas = { fonte, finalidade, chaves, ouco, idioma }

  const trocarFonte = (f: Fonte) => {
    if (gravando) return
    setFonte(f)
    if (f !== 'LINK') setOuco((o) => { const n = new Set(o); n.delete('legendayt'); return n })
  }

  const escolherFinalidade = (id: string) => {
    const f = FINALIDADES.find((x) => x.id === id)
    if (!f || gravando) return
    setFinalidade(id)
    setChaves(new Set(f.chaves))
    setOuco(new Set(f.ouco.filter((o) => o !== 'legendayt' || fonte === 'LINK')))
    falar('parada', 'Entendido, mestre. ' + f.fala + dicaDe(f, fonte))
  }

  const alternar = (conjunto: Set<string>, id: string) => { const n = new Set(conjunto); if (n.has(id)) n.delete(id); else n.add(id); return n }

  const alavanca = async () => {
    if (ocupado) return
    setErro('')
    setOcupado(true)
    try {
      if (fonte === 'LINK' || fonte === 'ARQ') {
        const entradas = fonte === 'LINK' ? links.split(/\s+/).filter(Boolean) : await Promise.all(arquivos.map((a) => api.enviarArquivo(a)))
        if (!entradas.length) { falar('parada', fonte === 'LINK' ? 'Cole pelo menos um link primeiro, mestre.' : 'Solte um arquivo primeiro, mestre.'); return }
        const r = await api.novosTrabalhos(entradas, opcoesDe(escolhas))
        if (r.recusados.length) setErro(r.recusados.map((x) => `${x.entrada}: ${x.erro}`).join(' · '))
        if (r.criados.length) {
          falar('pensando', fonte === 'LINK' ? 'Recebi a fita. Vou ver se tem legenda.' : 'Recebi o arquivo. Vou ouvir.')
          setLinks(''); setArquivos([])
        }
      } else if (gravando) {
        await api.pararGravacao()
        falar('pensando', 'Parando e guardando, mestre.')
        await atualizarGravacao()
      } else {
        const g = await api.iniciarGravacao({ ...pedidoDeGravacao(fonte), opcoes: opcoesDe(escolhas) })
        setGrav(g); antes.current = g.estado
        falar('ouvindo', 'Ouvido ligado, mestre.')
      }
    } catch (e) {
      setErro(mensagem(e)); falar('parada', `Não consegui: ${mensagem(e)}`)
    } finally {
      setOcupado(false)
    }
  }

  const niveis = grav?.niveis ?? {}
  const nEu = gravando ? niveis.microfone ?? 0 : 0
  const nOutros = gravando ? niveis.sistema ?? 0 : 0
  const angulo = FONTES.find((f) => f.id === fonte)?.angulo ?? 0
  const nomeFonte = FONTES.find((f) => f.id === fonte)?.nome ?? ''

  return (
    <div className="inicio">
      <div className={`maq metal${gravando ? ' gravando' : ''}`}>
        <span className="patina" />
        <div className="maq-in">
          <Engrenagem dentes={14} rodando={gravando} estilo={{ left: -70, bottom: -80, width: 230, height: 230 }} />
          <Engrenagem dentes={12} rodando={gravando} inverso estilo={{ right: -60, top: -70, width: 190, height: 190 }} />
          <Engrenagem dentes={10} rodando={gravando} estilo={{ left: '40%', bottom: -90, width: 150, height: 150, opacity: 0.3 }} />
          <div className="vapor"><i /><i /><i /></div>

          <div className="passo">
            <h4><b>①</b>De onde vem?</h4>
            <div className="placas">
              {FONTES.map((f) => (
                <button key={f.id} className="fin metal gravado" aria-pressed={fonte === f.id} onClick={() => trocarFonte(f.id)}><small>{f.icone}</small>{f.nome}</button>
              ))}
            </div>
          </div>

          <div className="fins">
            <h4><b>②</b>O que vamos fazer com isso?</h4>
            <div className="placas">
              {FINALIDADES.map((f) => (
                <button key={f.id} className="fin metal gravado" aria-pressed={finalidade === f.id} onClick={() => escolherFinalidade(f.id)}><small>{f.icone}</small>{f.nome}</button>
              ))}
            </div>
            <div className="fin-desc">
              {fin ? <><b>{fin.nome.toUpperCase()}</b> · {fin.fala}{dicaDe(fin, fonte)}</> : 'Escolha o que quer no fim e eu ajusto as chaves. Ou mexa nelas à mão.'}
            </div>
          </div>

          <div className="col">
            <Ponteiro nome="EU" nivel={nEu} />
            <div className="seletor">
              {FONTES.map((f) => {
                const a = (f.angulo * Math.PI) / 180
                return (
                  <button key={f.id} className="lab" aria-pressed={fonte === f.id} onClick={() => trocarFonte(f.id)}
                    style={{ left: (120 + 98 * Math.sin(a)).toFixed(0) + 'px', top: (124 - 98 * Math.cos(a) + 4).toFixed(0) + 'px' }}>{f.nome}</button>
                )
              })}
              <div className="botao-rot anel-metal" style={{ transform: `rotate(${angulo}deg)` }} onClick={() => trocarFonte(FONTES[(FONTES.findIndex((f) => f.id === fonte) + 1) % FONTES.length].id)} />
            </div>
            <div className="chaves ouco">
              <h4>Como eu ouço</h4>
              {OUCO.map((o) => (
                <button key={o.id} className="chave" aria-pressed={ouco.has(o.id)} aria-disabled={o.id === 'legendayt' && fonte !== 'LINK'}
                  onClick={() => setOuco(alternar(ouco, o.id))}><span className="tr"><i className="al" /></span><span className="t">{o.nome}</span></button>
              ))}
            </div>
          </div>

          <div className="centro">
            <Nixie texto={hms(gravando ? grav?.decorrido ?? 0 : 0)} />
            <div className="escotilha anel-metal">
              <div className="vidro">
                <Osciloscopio nivel={(nEu + nOutros) / 2} ativo={fonte !== 'LINK' && fonte !== 'ARQ'} gravando={gravando} />
                <div className="mira"><i style={{ left: '30%' }} /><i style={{ left: '40%' }} /><i style={{ left: '60%' }} /><i style={{ left: '70%' }} /></div>
                {fonte === 'TELA' && <div className="tela-fake"><b /><i style={{ top: '22%', width: '42%' }} /><i style={{ top: '34%', width: '30%' }} /><i style={{ top: '46%', width: '50%' }} /><i style={{ top: '58%', width: '36%' }} /></div>}
                <div className="miolo">
                  {gravando ? <><b>OUVIDO LIGADO</b>{fonte === 'TELA' ? 'tela + áudio' : 'fale à vontade'}</>
                    : fonte === 'LINK' ? <><b>INSIRA A FITA</b>um link por linha (lote)<textarea rows={2} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="youtube.com/…" aria-label="Links" /></>
                    : fonte === 'ARQ' ? (
                      <div onClick={() => seletor.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setArquivos([...e.dataTransfer.files]) }} style={{ cursor: 'pointer' }}>
                        <b>{arquivos.length ? `${arquivos.length} ARQUIVO${arquivos.length > 1 ? 'S' : ''} PRONTO${arquivos.length > 1 ? 'S' : ''}` : 'SOLTE O ARQUIVO'}</b>
                        {arquivos.length ? arquivos.map((a) => a.name).join(', ').slice(0, 60) : <>áudio ou vídeo<br /><span style={{ color: '#6E6B82' }}>.mp3 .opus .mp4 .mkv</span></>}
                        <input ref={seletor} type="file" multiple hidden accept="audio/*,video/*" onChange={(e) => setArquivos([...(e.target.files ?? [])])} />
                      </div>
                    ) : <><b>{fonte === 'TELA' ? 'TELA + ÁUDIO' : fonte === 'PC' ? 'SOM DO PC' : 'MICROFONE'}</b>puxe a alavanca</>}
                </div>
              </div>
            </div>
            <button className={`alavanca${gravando ? ' gravando' : ''}`} role="switch" aria-checked={gravando} aria-label={fonte === 'LINK' || fonte === 'ARQ' ? 'Enviar' : 'Gravar'} onClick={() => void alavanca()} disabled={ocupado}>
              <div className="base metal"><span className="l gravado">espera</span><span className="r gravado">{fonte === 'LINK' || fonte === 'ARQ' ? 'enviar' : 'gravar'}</span></div>
              <i className="lamp s" /><i className="lamp g" />
              <div className="haste" /><div className="pino" />
            </button>
          </div>

          <div className="col">
            <Ponteiro nome="OUTROS" nivel={nOutros} />
            <div className="chaves">
              <h4>Depois de revelar</h4>
              {CHAVES.map((c) => (
                <button key={c.id} className="chave" aria-pressed={chaves.has(c.id)} onClick={() => setChaves(alternar(chaves, c.id))}
                  title={AGENTE_DA_CHAVE[c.id] ? 'Feito por um agente de IA' : 'Feito pelo código, sem IA'}><span className="tr"><i className="al" /></span><span className="t">{c.nome}</span></button>
              ))}
              {chaves.has('legenda') && (
                <label className="idioma">Traduzir para <select value={idioma} onChange={(e) => setIdioma(e.target.value)}>{IDIOMAS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
              )}
            </div>
          </div>

          <div className="rodape-maq">
            <span><b>{nomeFonte}</b> · {fonte === 'LINK' || fonte === 'ARQ' ? 'texto com horário' : '48 kHz · 2 FAIXAS'}</span>
            <span>{fonte === 'LINK' || fonte === 'ARQ' ? 'COM LEGENDA BOA EU MOSTRO OS TRECHOS' : 'O ÁUDIO É APAGADO DEPOIS DE TRANSCREVER'}</span>
            {erro ? <span role="alert" style={{ color: 'var(--rec)' }}>{erro}</span> : <span>SALVA EM <b>{raiz || '…'}</b></span>}
          </div>
        </div>
        <Rebites />
      </div>
    </div>
  )
}
