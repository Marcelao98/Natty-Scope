import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { pedirAgentes } from '../benjamim/pedir'
import { Fita } from '../aparelhos/Fita'
import { Nixie } from '../aparelhos/Nixie'
import { Rebites } from '../aparelhos/Rebites'
import { duracaoDe, falasDaFita, indiceEm, linhasDe, marcasDeTela, objetivoDoTrecho } from '../mesa'
import { useNatty } from '../natty'
import type { Detalhe, TelaVisual } from '../tipos'
import { hms, limitar, ms } from '../util'

const AGENTES_DA_MESA: [string, string][] = [['escrivao', 'Pontos-chave'], ['preceptor', 'Explicação'], ['secretario', 'Ata'], ['cartas', 'Flashcards'], ['perito', 'Laudo de bugs'], ['apresentador', 'Apresentação']]
const COR_PESSOA = ['var(--audio)', '#F5B8D9', 'var(--video)']

interface Props { slug: string | null; inicio: number; voltar: () => void; atualizar: () => void }

/** A mesa: o vídeo na moldura, a transcrição no papel, o deck de teclas e a fita com o cabeçote. */
export function Mesa({ slug, inicio, voltar, atualizar }: Props) {
  const { falar } = useNatty()
  const [d, setD] = useState<Detalhe | null>(null)
  const [telas, setTelas] = useState<TelaVisual[]>([])
  const [erro, setErro] = useState('')
  const [pos, setPos] = useState(inicio)
  const [tocando, setTocando] = useState(false)
  const [janela, setJanela] = useState(300)
  const [selIn, setSelIn] = useState<number | null>(null)
  const [selOut, setSelOut] = useState<number | null>(null)
  const [marcas, setMarcas] = useState<number[]>([])
  const [pedidos, setPedidos] = useState<Set<string>>(new Set(['escrivao']))
  const [certo, setCerto] = useState('')
  const papel = useRef<HTMLDivElement>(null)

  const carregar = useCallback(async () => {
    if (!slug) return
    try {
      const det = await api.video(slug)
      setD(det)
      setTelas(det.tem_visual ? await api.visual(slug).catch(() => []) : [])
      setErro('')
    } catch (e) { setErro(e instanceof Error ? e.message : String(e)) }
  }, [slug])

  useEffect(() => { setD(null); setPos(inicio); setSelIn(null); setSelOut(null); setMarcas([]); void carregar() }, [slug, inicio, carregar])

  const linhas = useMemo(() => (d ? linhasDe(d) : []), [d])
  const DUR = d ? duracaoDe(d, linhas) : 60
  const atual = indiceEm(linhas, (l) => l.inicio, pos)
  const linha = linhas[atual]
  const telaI = telas.length ? indiceEm(telas, (t) => t.inicio, pos) : -1
  const tela = telaI >= 0 ? telas[telaI] : null
  const pessoas = Math.max(1, new Set(linhas.map((l) => l.pessoa)).size)
  const dentro = !!linha && pos < linha.fim + 3

  const ir = useCallback((s: number) => setPos(limitar(s, 0, DUR)), [DUR])

  useEffect(() => {
    if (!tocando) return
    const t = setInterval(() => setPos((p) => { if (p >= DUR) { setTocando(false); return p } return p + 0.8 }), 100)
    return () => clearInterval(t)
  }, [tocando, DUR])

  useEffect(() => {
    const el = papel.current?.querySelectorAll<HTMLElement>('.seg')[atual]
    if (el && papel.current) papel.current.scrollTo({ top: el.offsetTop - papel.current.clientHeight / 2 + 20, behavior: 'smooth' })
  }, [atual])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName)) return
      if (e.code === 'Space') { e.preventDefault(); setTocando((t) => !t) }
      else if (e.key === 'i') setSelIn(pos)
      else if (e.key === 'o') setSelOut(pos)
      else if (e.key === 'ArrowLeft') ir(pos - 10)
      else if (e.key === 'ArrowRight') ir(pos + 10)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [pos, ir])

  if (!slug) return <div className="mesa"><div className="vazia"><h2>A mesa está vazia.</h2><p>Escolha um vídeo na estante para ler aqui.</p><button className="plaquinha metal gravado" onClick={voltar}>Ir para a estante</button></div></div>
  if (erro) return <div className="mesa"><div className="vazia"><h2>Não consegui abrir.</h2><p role="alert">{erro}</p><button className="plaquinha metal gravado" onClick={voltar}>Voltar</button></div></div>
  if (!d) return <div className="mesa"><div className="vazia"><p>Abrindo…</p></div></div>

  const titulo = String((d.fonte as { titulo?: string }).titulo ?? slug)
  const nomeDe = (l: { quem: string }) => l.quem || ''
  const renomeaveis = [...new Set([...Object.keys(d.nomes), ...linhas.map((l) => l.quem).filter((q) => /^Pessoa \d+$/.test(q))])]
  const selecao = selIn != null && selOut != null && selOut > selIn

  const darNome = async (chave: string, valor: string) => {
    const nomes = { ...d.nomes, [chave]: valor.trim() }
    if (!valor.trim()) delete nomes[chave]
    try { await api.nomes(slug, nomes); await carregar(); falar('parada', 'Troquei o nome, mestre.') } catch (e) { falar('parada', String(e)) }
  }

  const corrigir = async () => {
    const errado = linha?.trechos[0]
    if (!errado || !certo.trim()) return
    try { await api.corrigir(slug, errado, certo.trim(), true); setCerto(''); await carregar(); falar('parada', 'Corrigi e guardei no glossário.') } catch (e) { falar('parada', String(e)) }
  }

  const mandar = async () => {
    const ids = [...pedidos]
    if (!ids.length) { falar('parada', 'Marque pelo menos um agente, mestre.'); return }
    try {
      const trecho = objetivoDoTrecho(ms, selIn, selOut)
      falar('pensando', 'Chamando os agentes, mestre.')
      const r = await pedirAgentes(slug, ids, trecho)
      falar('parada', `Pronto, mestre: ${r.mensagem}.`)
      atualizar()
    } catch (e) { falar('parada', `Não consegui pedir: ${e instanceof Error ? e.message : String(e)}`) }
  }

  const montarSlides = async () => {
    try { const r = await api.slides(slug); falar('parada', `Slides prontos: ${r.gerados.join(', ')}.`); await carregar() } catch (e) { falar('parada', e instanceof Error ? e.message : String(e)) }
  }

  const alternarPedido = (id: string) => setPedidos((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <div className="mesa">
      <div className="palco">
        <div className="moldura metal">
          <div className="player">
            <div className="print troca" key={telaI}>
              <div className="sweep" />
              {tela?.frame ? <img src={api.urlFrame(slug, tela.frame)} alt="Tela gravada" /> : (
                <><h3>{tela ? (tela.texto.split('\n').find((x) => x.trim()) ?? 'Tela') : titulo}</h3>
                  <ul>{tela ? tela.texto.split('\n').filter((x) => x.trim()).slice(1, 6).map((x, i) => <li key={i}>{x}</li>) : <li>Só áudio: não há tela gravada.</li>}</ul></>
              )}
            </div>
            <div className="legenda" aria-live="off">{dentro && linha && <><small style={{ color: COR_PESSOA[Math.min(linha.pessoa, 2)] }}>{nomeDe(linha).toUpperCase()}</small>{linha.texto}</>}</div>
            <div className="cantos">
              <span style={{ left: 14, top: 10 }}>{tocando ? '▶ PERCORRENDO (×8)' : '▶ PARADO'}</span>
              {telas.length > 0 && <span style={{ right: 14, top: 10 }}>TELA {telaI + 1}/{telas.length}</span>}
              <span style={{ right: 14, bottom: 8 }}>{titulo.toUpperCase().slice(0, 40)}</span>
            </div>
          </div>
          <Rebites />
        </div>
        <div>
          {renomeaveis.length > 0 && (
            <div className="nomes">QUEM É QUEM {renomeaveis.map((k) => <input key={k} defaultValue={d.nomes[k] ?? ''} placeholder={k} aria-label={k} onBlur={(e) => { if ((d.nomes[k] ?? '') !== e.target.value.trim()) void darNome(k, e.target.value) }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />)}</div>
          )}
          <div className="papel-wrap">
            <div className="papel" ref={papel}>
              {linhas.map((l, i) => (
                <div key={i} className={`seg${i === atual ? ' sel' : ''}`} onClick={() => ir(l.inicio)}>
                  <span className="h">{ms(l.inicio)}</span>{l.quem && <span className="q">{l.quem}:</span>}{l.texto}{l.duvida && <> <mark>[?]</mark></>}
                </div>
              ))}
              {!linhas.length && <div className="seg">Este vídeo ainda não tem texto.</div>}
            </div>
          </div>
          {linha?.duvida && dentro && linha.trechos[0] && (
            <div className="corrigir metal">
              <span className="gravado" style={{ letterSpacing: '.04em', fontSize: 12 }}>Ouvi <b>“{linha.trechos[0]}”</b>. Certo:</span>
              <input type="text" value={certo} onChange={(e) => setCerto(e.target.value)} placeholder="como escreve?" onKeyDown={(e) => { if (e.key === 'Enter') void corrigir() }} />
              <button onClick={() => void corrigir()}>Corrigir</button>
            </div>
          )}
        </div>
      </div>

      <div className="deck metal">
        <Nixie texto={hms(pos)} pequeno />
        <div className="teclas">
          <button className="tecla metal" title="Início" onClick={() => ir(0)}>⏮</button>
          <button className="tecla metal" title="−10 s" onClick={() => ir(pos - 10)}>◀◀</button>
          <button className={`tecla metal${tocando ? ' ap' : ''}`} title="Percorrer o texto (×8)" onClick={() => setTocando((t) => !t)}>{tocando ? '❚❚' : '▶'}</button>
          <button className="tecla metal" title="+10 s" onClick={() => ir(pos + 10)}>▶▶</button>
        </div>
        <div className="teclas">
          <button className="tecla mini metal" onClick={() => { setSelIn(pos); if (selOut != null && selOut <= pos) setSelOut(null) }}>I · ENTRADA</button>
          <button className="tecla mini metal" onClick={() => { setSelOut(pos); if (selIn == null || selIn >= pos) setSelIn(Math.max(0, pos - 60)) }}>O · SAÍDA</button>
          <button className="tecla mini rec-t metal" onClick={() => { setMarcas((m) => [...m, pos]); falar('vendo', `Marquei ${ms(pos)}.`) }}>📌 MARCAR</button>
        </div>
        <div className="zoom"><span>JANELA</span><input type="range" min="60" max="1800" step="10" value={janela} onChange={(e) => setJanela(+e.target.value)} aria-label="Janela da fita" /><span>{ms(janela).replace(/^0/, '')}</span></div>
        <Rebites />
      </div>

      <div className="fita-wrap">
        <Fita duracao={DUR} pos={pos} janela={janela} falas={falasDaFita(linhas)} telas={marcasDeTela(telas)} pessoas={pessoas} selIn={selecao ? selIn : null} selOut={selecao ? selOut : null} marcas={marcas} onPos={ir} />
      </div>

      <div className="exportar metal">
        <span className="osd">{selecao ? `TRECHO ${ms(selIn!)} → ${ms(selOut!)} · ${ms(selOut! - selIn!)}` : 'PEDIR OU BAIXAR'}</span>
        <div className="chips">
          {AGENTES_DA_MESA.map(([id, nome]) => <button key={id} className="chip" aria-pressed={pedidos.has(id)} onClick={() => alternarPedido(id)}>{nome}</button>)}
        </div>
        <button className="plaquinha metal gravado" onClick={() => void mandar()}>Mandar a Natty</button>
        {d.tem_visual && <button className="plaquinha oco gravado" onClick={() => void montarSlides()}>Montar slides</button>}
        <div className="baixar">
          {['txt', 'srt', 'vtt', 'md', 'csv'].map((f) => <a key={f} className="chip" href={api.urlExportar(slug, f)} download>{f.toUpperCase()}</a>)}
          {d.gerados.map((g) => <a key={g} className="chip" href={api.urlArquivo(slug, g)} target="_blank" rel="noreferrer" title={g}>{g.length > 24 ? g.slice(0, 22) + '…' : g}</a>)}
        </div>
        <Rebites />
      </div>
    </div>
  )
}
