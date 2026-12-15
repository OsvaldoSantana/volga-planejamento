export type ChaveParametro =
  | 'dias_sem_interacao_alerta'
  | 'dias_sem_interacao_critico'
  | 'dias_ate_mobilizacao_alerta'
  | 'dias_ate_mobilizacao_critico'

export type Parametros = Record<ChaveParametro, number>

/** Valores do seed 0002, usados quando a tabela não responde. */
export const PARAMETROS_PADRAO: Parametros = {
  dias_sem_interacao_alerta: 7,
  dias_sem_interacao_critico: 14,
  dias_ate_mobilizacao_alerta: 60,
  dias_ate_mobilizacao_critico: 30,
}

export const CHAVES_PARAMETRO = Object.keys(PARAMETROS_PADRAO) as ChaveParametro[]

export type Nivel = 'ok' | 'alerta' | 'critico'

/** Converte linhas de `parametros_alerta` em objeto, completando com o padrão. */
export function lerParametros(
  linhas: { chave: string; valor: number | null }[] | null | undefined,
): Parametros {
  const p: Parametros = { ...PARAMETROS_PADRAO }
  for (const l of linhas ?? []) {
    if ((CHAVES_PARAMETRO as string[]).includes(l.chave) && Number.isFinite(l.valor)) {
      p[l.chave as ChaveParametro] = Number(l.valor)
    }
  }
  return p
}

/** Mesma regra que a tabela de obras usava fixa: acima de 7 alerta, acima de 14 crítico. */
export function nivelSemInteracao(dias: number | null | undefined, p: Parametros): Nivel {
  if (typeof dias !== 'number') return 'ok'
  if (dias > p.dias_sem_interacao_critico) return 'critico'
  if (dias > p.dias_sem_interacao_alerta) return 'alerta'
  return 'ok'
}

/** Mobilização próxima: faltando até N dias (e ainda não passou). */
export function nivelMobilizacao(dias: number | null | undefined, p: Parametros): Nivel {
  if (typeof dias !== 'number' || dias < 0) return 'ok'
  if (dias <= p.dias_ate_mobilizacao_critico) return 'critico'
  if (dias <= p.dias_ate_mobilizacao_alerta) return 'alerta'
  return 'ok'
}

/** Regras de coerência; devolve mensagens em português (vazio = válido). */
export function validarParametros(p: Parametros): string[] {
  const erros: string[] = []
  for (const c of CHAVES_PARAMETRO) {
    const v = p[c]
    if (!Number.isInteger(v) || v < 1 || v > 365) {
      erros.push(`"${c}" deve ser um número inteiro entre 1 e 365.`)
    }
  }
  if (erros.length) return erros
  if (p.dias_sem_interacao_alerta >= p.dias_sem_interacao_critico) {
    erros.push('Dias sem interação: o alerta precisa ser menor que o crítico.')
  }
  if (p.dias_ate_mobilizacao_alerta <= p.dias_ate_mobilizacao_critico) {
    erros.push('Dias até a mobilização: o alerta precisa ser maior que o crítico.')
  }
  return erros
}
