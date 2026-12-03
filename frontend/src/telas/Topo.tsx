import { TEMAS } from '../temas'
import type { Vista } from '../tipos'

const ABAS: [Vista, string][] = [['boas', 'Início'], ['captar', 'Captar'], ['estante', 'Estante'], ['mesa', 'Mesa']]

interface Props { vista: Vista; ir: (v: Vista) => void; tema: string; mudarTema: (id: string) => void; revelando: number; abrirAjustes: () => void }

export function Topo({ vista, ir, tema, mudarTema, revelando, abrirAjustes }: Props) {
  const atual = TEMAS.find((t) => t.id === tema) ?? TEMAS[0]
  return (
    <>
      <header className="topo">
        <div className="marca metal gravado" style={{ fontSize: 16 }}>NattyScope<small>ela ouve e vê</small>
          <i className="reb a" style={{ left: 5, top: 5, width: 6, height: 6 }} /><i className="reb d" style={{ right: 5, bottom: 5, width: 6, height: 6 }} /></div>
        <nav className="abas" role="tablist">
          {ABAS.map(([id, nome]) => (
            <button key={id} className="metal gravado" role="tab" aria-selected={vista === id} onClick={() => ir(id)}>
              {nome}{id === 'estante' && revelando > 0 && <span className="n"> {revelando}</span>}
            </button>
          ))}
        </nav>
        <div className="temas">
          {TEMAS.map((t) => (
            <button key={t.id} title={t.nome} aria-label={t.nome} aria-pressed={tema === t.id} onClick={() => mudarTema(t.id)}><span style={{ background: t.amostra }} /></button>
          ))}
        </div>
        <button className="engrenagem-btn metal gravado" onClick={abrirAjustes} title="Ajustes e oficina" aria-label="Ajustes">⚙</button>
      </header>
      <div className="tema-nome osd">{atual.nome.toUpperCase()} — {atual.descricao}</div>
    </>
  )
}
