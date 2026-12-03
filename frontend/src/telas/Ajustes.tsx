import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { Rebites } from '../aparelhos/Rebites'
import { useNatty } from '../natty'
import type { AgenteInfo, ItemSaude } from '../tipos'
import { gravar, ler, nomeAgente, type ConfigBenjamim } from '../benjamim/config'
import { estadoDaFila, testar } from '../benjamim/servico'
import { atualizar } from '../benjamim/pedir'

const TRATAMENTOS = ['mestre', 'mestra', 'chefe', 'comandante']

interface Props { aberto: boolean; fechar: () => void; raiz: string }

/** Tratamento, a IA da Natty (agentes) e a oficina: o que a máquina precisa para funcionar. */
export function Ajustes({ aberto, fechar, raiz }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const { tratamento, setTratamento, falar } = useNatty()
  const [saude, setSaude] = useState<ItemSaude[] | null>(null)
  const [agentes, setAgentes] = useState<{ claude: boolean; lista: AgenteInfo[] } | null>(null)
  const [bj, setBj] = useState<ConfigBenjamim>(ler)
  const [teste, setTeste] = useState('')
  const mudar = (p: Partial<ConfigBenjamim>) => { const novo = { ...bj, ...p }; setBj(novo); gravar(novo) }
  const mover = (i: number, d: number) => {
    const fila = [...bj.fila]; const j = i + d
    if (j < 0 || j >= fila.length) return
    ;[fila[i], fila[j]] = [fila[j], fila[i]]; mudar({ fila })
  }
  const provar = async () => {
    setTeste('Conectando…')
    try {
      const lista = await testar(await atualizar(bj))
      setTeste(lista.length ? `Conectou. Agentes: ${lista.map((a) => `${a.label} (${a.status})`).join(', ')}.` : 'Conectou, mas o Benjamim não tem agente nenhum.')
    } catch (e) { setTeste(e instanceof Error ? e.message : String(e)) }
  }

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberto && !d.open) {
      d.showModal()
      api.saude().then(setSaude).catch(() => setSaude([]))
      api.agentes().then(setAgentes).catch(() => setAgentes(null))
    }
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <dialog id="ajustes" ref={ref} onClose={fechar} onClick={(e) => { if (e.target === ref.current) fechar() }}>
      <div className="aj metal">
        <div className="aj-in">
          <div>
            <h3>Como me chamar</h3>
            <div className="linha"><span>Tratamento</span>
              <span><select value={tratamento} aria-label="Tratamento" onChange={(e) => { setTratamento(e.target.value); falar('parada', 'Combinado, mestre.') }}>
                {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}</select></span></div>
          </div>
          <div>
            <h3>IA da Natty</h3>
            <div className="linha"><i className={`lampada${agentes?.claude ? ' ok' : ' aviso'}`} /><span>Claude Code</span><span>{agentes ? (agentes.claude ? 'instalado' : 'não encontrado') : '…'}</span></div>
            <div className="linha"><i className={`lampada${bj.ligado ? ' ok' : ''}`} /><span>Benjamim (vários agentes)</span>
              <span><label><input type="checkbox" checked={bj.ligado} onChange={(e) => mudar({ ligado: e.target.checked })} /> usar</label></span></div>
            {bj.ligado && (
              <div className="benjamim-cfg">
                <div className="linha"><span>Benjamim</span><span><label><input type="checkbox" checked={bj.embutido} onChange={(e) => mudar({ embutido: e.target.checked })} /> ligar o deste PC sozinha</label></span></div>
                {!bj.embutido && <>
                <label className="linha"><span>Endereço</span><input value={bj.url} aria-label="Endereço do Benjamim" onChange={(e) => mudar({ url: e.target.value })} /></label>
                <label className="linha"><span>Token</span><input type="password" value={bj.token} aria-label="Token do Benjamim" onChange={(e) => mudar({ token: e.target.value })} /></label>
                </>}
                <div className="linha"><span>Ordem de tentativa</span><span /></div>
                {bj.fila.map((id, i) => {
                  const st = estadoDaFila(bj).find((s) => s.id === id)
                  return (
                    <div className="linha" key={id}>
                      <span>{i + 1}. {nomeAgente(id)}{st?.situacao === 'descansando' ? ` (descansando: ${st.erro ?? ''})` : st?.situacao === 'ok' ? ' ✓' : ''}</span>
                      <span><button className="plaquinha metal" aria-label={`Subir ${nomeAgente(id)}`} onClick={() => mover(i, -1)}>↑</button> <button className="plaquinha metal" aria-label={`Descer ${nomeAgente(id)}`} onClick={() => mover(i, 1)}>↓</button></span>
                    </div>
                  )
                })}
                <div className="linha"><button className="plaquinha metal" onClick={provar}>Testar conexão</button><span>{teste}</span></div>
              </div>
            )}
            <p style={{ fontSize: 12, color: '#8d88a0', marginTop: 6 }}>Gravar e transcrever funcionam sem IA. Ela só entra nos pontos-chave, na ata, nos flashcards e no laudo de bugs, e só lê e escreve dentro da pasta do vídeo (terminal e internet ela recusa). Com o Benjamim, se um agente falhar, o próximo da lista assume.</p>
            {agentes && <p style={{ fontSize: 12, color: '#8d88a0' }}>Agentes: {agentes.lista.map((a) => a.nome).join(', ')}.</p>}
          </div>
          <div>
            <h3>Oficina (o que a máquina precisa)</h3>
            {saude === null && <div className="linha"><span>Conferindo…</span></div>}
            {saude?.map((i) => (
              <div className="linha" key={i.id} title={i.ok ? '' : i.ajuda}>
                <i className={`lampada${i.ok ? ' ok' : i.nivel === 'essencial' ? ' aviso' : ''}`} /><span>{i.nome}</span><span>{i.ok ? 'ok' : i.nivel === 'essencial' ? 'falta (essencial)' : 'falta (opcional)'}</span>
              </div>
            ))}
            {saude?.filter((i) => !i.ok).map((i) => <p key={i.id} style={{ fontSize: 12, color: '#8d88a0', marginTop: 6 }}><b>{i.nome}:</b> {i.ajuda}</p>)}
          </div>
          <div>
            <h3>Onde fica</h3>
            <div className="linha"><span>Pasta das transcrições</span><span>{raiz}</span></div>
          </div>
          <button className="plaquinha metal gravado fechar" onClick={fechar}>Fechar</button>
        </div>
        <Rebites />
      </div>
    </dialog>
  )
}
