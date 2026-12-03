/** Configuração do Benjamim guardada neste navegador (nada disso vai para o servidor da Natty). */
export interface ConfigBenjamim { ligado: boolean; embutido: boolean; url: string; token: string; fila: string[] }

export const PADRAO: ConfigBenjamim = { ligado: false, embutido: true, url: 'http://127.0.0.1:7788', token: '', fila: ['claude', 'codex', 'opencode'] }
const CHAVE = 'nattyscope-benjamim'

export function ler(): ConfigBenjamim {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Partial<ConfigBenjamim> | null
    if (bruto && typeof bruto === 'object') {
      return { ...PADRAO, ...bruto, fila: Array.isArray(bruto.fila) && bruto.fila.length ? bruto.fila.map(String) : PADRAO.fila }
    }
  } catch { /* storage bloqueado ou texto quebrado: usa o padrão */ }
  return { ...PADRAO }
}

export function gravar(c: ConfigBenjamim) {
  try { localStorage.setItem(CHAVE, JSON.stringify(c)) } catch { /* sem storage: vale só até fechar a aba */ }
}

export const NOMES: Record<string, string> = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode' }
export const nomeAgente = (id: string) => NOMES[id] ?? id
