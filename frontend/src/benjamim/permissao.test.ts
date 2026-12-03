import { describe, expect, it } from 'vitest'
import { decidir, dentroDe, limpar, opcaoPara } from './permissao'

const zonas = { pasta: '/dados/transcricoes/aula', leitura: ['/proj/.claude/agents'] }
const op = [{ optionId: 'a', kind: 'allow_once' }, { optionId: 'aa', kind: 'allow_always' }, { optionId: 'r', kind: 'reject_once' }]

describe('permissão do agente', () => {
  it('limpa .. e confere se está dentro da pasta', () => {
    expect(limpar('/a/b/../c/./d')).toBe('/a/c/d')
    expect(dentroDe('/dados/transcricoes/aula/x.md', zonas.pasta)).toBe(true)
    expect(dentroDe('/dados/transcricoes/aula/../outra/x.md', zonas.pasta)).toBe(false)
    expect(dentroDe('/dados/transcricoes/aula2/x.md', zonas.pasta)).toBe(false)
  })
  it('deixa escrever na pasta do vídeo e ler os agentes', () => {
    expect(decidir({ toolCall: { kind: 'edit', locations: [{ path: '/dados/transcricoes/aula/ata-geral.md' }] } }, zonas).permitir).toBe(true)
    expect(decidir({ toolCall: { kind: 'read', rawInput: { file_path: '/proj/.claude/agents/escrivao.md' } } }, zonas).permitir).toBe(true)
  })
  it('entende locations como lista de textos (formato do Benjamim)', () => {
    expect(decidir({ toolCall: { kind: 'edit', locations: ['/dados/transcricoes/aula/x.md'] } }, zonas).permitir).toBe(true)
    expect(decidir({ toolCall: { kind: 'edit', locations: ['/etc/passwd'] } }, zonas).permitir).toBe(false)
  })
  it('recusa terminal, rede e escrita fora da pasta (inclusive em .claude/agents)', () => {
    expect(decidir({ toolCall: { kind: 'execute' } }, zonas).permitir).toBe(false)
    expect(decidir({ toolCall: { kind: 'other', name: 'WebFetch' } }, zonas).permitir).toBe(false)
    expect(decidir({ toolCall: { kind: 'edit', locations: [{ path: '/proj/.claude/agents/escrivao.md' }] } }, zonas).permitir).toBe(false)
    expect(decidir({ toolCall: { kind: 'edit', locations: [{ path: '/dados/transcricoes/aula/../outra/x.md' }] } }, zonas).permitir).toBe(false)
  })
  it('na dúvida recusa: escrita sem caminho e ferramenta desconhecida', () => {
    expect(decidir({ toolCall: { kind: 'edit' } }, zonas).permitir).toBe(false)
    expect(decidir({}, zonas).permitir).toBe(false)
  })
  it('nunca escolhe "sempre permitir"', () => {
    expect(opcaoPara({ permitir: true, porque: '' }, op)?.optionId).toBe('a')
    expect(opcaoPara({ permitir: true, porque: '' }, [{ optionId: 'aa', kind: 'allow_always' }])).toBeUndefined()
    expect(opcaoPara({ permitir: false, porque: '' }, op)?.optionId).toBe('r')
  })
})
