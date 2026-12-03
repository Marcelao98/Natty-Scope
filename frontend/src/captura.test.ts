import { describe, expect, it } from 'vitest'
import { dicaDe, FINALIDADES, opcoesDe, pedidoDeGravacao } from './captura'

const base = { fonte: 'MIC' as const, finalidade: null, chaves: new Set<string>(), ouco: new Set<string>(), idioma: 'en' }

describe('opcoesDe', () => {
  it('sem nada marcado, só transcreve', () => {
    expect(opcoesDe(base)).toEqual({ texto: 'whisper', visual: 'nenhum', falantes: 'nao' })
  })

  it('cada chave de agente vira o agente certo, e a finalidade vira o objetivo', () => {
    const o = opcoesDe({ ...base, finalidade: 'reuniao', chaves: new Set(['pontos', 'ata']), ouco: new Set(['falantes']) })
    expect(o.agentes).toEqual(['escrivao', 'secretario'])
    expect(o.falantes).toBe('auto')
    expect(o.objetivo).toBe('Reunião')
  })

  it('ler a tela pede o visual "app" na gravação de tela e "aula" no resto; slides ligam a opção do servidor', () => {
    expect(opcoesDe({ ...base, fonte: 'TELA', ouco: new Set(['ocr']) }).visual).toBe('app')
    expect(opcoesDe({ ...base, fonte: 'ARQ', chaves: new Set(['slides']) })).toMatchObject({ visual: 'aula', slides: true })
  })

  it('legenda do vídeo primeiro só vale para link', () => {
    expect(opcoesDe({ ...base, fonte: 'LINK', ouco: new Set(['legendayt']) }).texto).toBe('legenda')
    expect(opcoesDe({ ...base, fonte: 'ARQ', ouco: new Set(['legendayt']) }).texto).toBe('whisper')
  })

  it('legenda traduzida diz o idioma no objetivo', () => {
    expect(opcoesDe({ ...base, chaves: new Set(['legenda']), idioma: 'es' }).objetivo).toBe('traduzir para espanhol')
  })
})

describe('gravação e finalidades', () => {
  it('cada origem ao vivo pede o que a CLI entende', () => {
    expect(pedidoDeGravacao('MIC')).toEqual({ microfone: true })
    expect(pedidoDeGravacao('PC')).toEqual({})
    expect(pedidoDeGravacao('TELA')).toEqual({ tela: true, microfone: true })
  })

  it('a finalidade não troca a origem: só dá uma dica quando a origem não é a que costuma servir', () => {
    const teste = FINALIDADES.find((f) => f.id === 'teste')!
    expect(dicaDe(teste, 'TELA')).toBe('')
    expect(dicaDe(teste, 'MIC')).toContain('tela')
  })
})
