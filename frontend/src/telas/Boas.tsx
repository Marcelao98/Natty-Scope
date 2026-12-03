import { useNatty } from '../natty'
import type { Vista } from '../tipos'

export function ArteNatty() {
  const { estado } = useNatty()
  return (
    <div className="arte-natty" data-e={estado}>
      <div className="halo" />
      <img src="/natty-scope.webp" alt="Natty" />
    </div>
  )
}

const FAZ: [string, string][] = [
  ['Transcrever', 'texto com horário, em português'],
  ['Separar quem falou', 'e trocar “Pessoa 2” pelo nome'],
  ['Pontos-chave e ata', 'decisões, tarefas e prazos'],
  ['Explicar do zero', 'no seu nível, e criar flashcards'],
  ['Legendar e traduzir', 'arquivos .srt e .vtt'],
  ['Ler a tela', 'slides e prints no horário da fala'],
  ['Achar bugs', 'num programa que você testou'],
  ['Apresentação', 'pptx, pdf ou página'],
  ['Buscar e perguntar', 'no que eu já ouvi'],
]

/** A tela inicial: quem é a Natty, como usar em três passos e o que ela sabe fazer. */
export function Boas({ ir }: { ir: (v: Vista) => void }) {
  const { tratamento } = useNatty()
  return (
    <div className="boas">
      <ArteNatty />
      <div className="boas-texto">
        <div className="ola">Olá, {tratamento}.</div>
        <h1>Eu sou a Natty.<br /><em>Eu ouço e vejo</em> por você.</h1>
        <p className="lead">Me dê um vídeo, um áudio, uma reunião ou a sua tela. Eu transcrevo com horário e depois transformo no que você precisar: ata, estudo, legenda, slides ou uma lista de bugs. Tudo acontece neste computador.</p>
        <h3>Como usar, em três passos</h3>
        <div className="passos">
          <div className="passo-card"><span className="num metal">1</span><b>Diga de onde vem</b>Microfone, som do computador, a tela, um link do YouTube (ou de outro site) ou um arquivo que você arrasta.</div>
          <div className="passo-card"><span className="num metal">2</span><b>Diga o que quer no fim</b>Uma ata, um estudo, uma legenda, um laudo de bugs. Eu já ajusto as chaves para você.</div>
          <div className="passo-card"><span className="num metal">3</span><b>Puxe a alavanca</b>Eu gravo ou baixo, ouço, e vou revelando. Você acompanha na estante e lê na mesa.</div>
        </div>
        <h3>O que eu sei fazer</h3>
        <div className="faz">{FAZ.map(([t, d]) => <div key={t}><b>{t}</b>{d}</div>)}</div>
        <div className="botoes">
          <button className="plaquinha metal gravado" onClick={() => ir('captar')}>Começar</button>
          <button className="plaquinha oco" onClick={() => ir('estante')}>Ver o que já revelei</button>
        </div>
        <div className="priv">O áudio é apagado depois de transcrever. Nada sai do seu computador.</div>
      </div>
    </div>
  )
}
