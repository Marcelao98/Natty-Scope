import { describe, expect, it } from 'vitest'
import { duracaoTexto, nomeDaEntrada, selosDe, takesDe } from './takes'
import type { Trabalho, Video } from './tipos'

const video = (o: Partial<Video> = {}): Video => ({ slug: 'a', titulo: 'Aula', tipo: 'arquivo', duracao_s: 125, origem: 'whisper', duvidosos: 0, glossario: 0, gerados: [], ...o })
const trabalho = (o: Partial<Trabalho> = {}): Trabalho => ({ id: '1', entrada: 'https://youtu.be/x', estado: 'rodando', progresso: 40, etapa: 'Ouvindo', pasta: null, erro: null, criado: 1, inicio: 1, fim: null, pista: 'transcricao', ...o })

describe('selosDe', () => {
  it('os arquivos gerados viram etiquetas, sem repetir', () => {
    expect(selosDe(['pontos-chave-a.md', 'pontos-chave-b.md', 'ata-x.md', 'ata-x.docx', 'slides.html']).map((s) => s.nome)).toEqual(['Pontos-chave', 'Ata', 'Slides'])
  })
  it('pasta sem nada gerado não tem etiqueta', () => expect(selosDe([])).toEqual([]))
})

describe('takesDe', () => {
  it('o que está sendo revelado vem antes dos prontos, com o progresso', () => {
    const t = takesDe([video()], [trabalho()])
    expect(t.map((x) => x.estado)).toEqual(['revelando', 'pronto'])
    expect(t[0]).toMatchObject({ pct: 40, etapa: 'Ouvindo', tipo: 'aula' })
  })
  it('trabalho que deu erro aparece com a mensagem; o dos agentes não vira bobina', () => {
    const t = takesDe([], [trabalho({ estado: 'erro', erro: 'Áudio cortado.' }), trabalho({ id: '2', pista: 'agentes' })])
    expect(t).toHaveLength(1)
    expect(t[0]).toMatchObject({ estado: 'erro', erro: 'Áudio cortado.' })
  })
  it('gravação de tela (com slides ou laudo) é do tipo tela', () => {
    expect(takesDe([video({ gerados: ['pericia-x.md'] })], [])[0].tipo).toBe('tela')
  })
})

describe('textos', () => {
  it('duração com e sem hora', () => {
    expect(duracaoTexto(125)).toBe('02:05')
    expect(duracaoTexto(3725)).toBe('1:02:05')
    expect(duracaoTexto(null)).toBe('—')
  })
  it('nome de um link ou caminho', () => {
    expect(nomeDaEntrada('/tmp/x/reuniao%20final.mp4')).toBe('reuniao final.mp4')
    expect(nomeDaEntrada('https://site.com/v/')).toBe('v')
  })
})
