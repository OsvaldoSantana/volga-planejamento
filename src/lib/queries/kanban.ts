import { createClient } from '@/lib/supabase/server'
import { lerParametros, type Parametros } from '@/lib/dominio/alertas'
import { valoresAtivos, type Opcao } from '@/lib/dominio/opcoes'
import { ORDEM_SITUACAO_PADRAO, type ObraKanban } from '@/lib/dominio/situacao'

export type KanbanData = {
  obras: ObraKanban[]
  situacoes: string[]
  parametros: Parametros
}

export async function getKanbanData(): Promise<KanbanData> {
  const supabase = await createClient()

  const [obrasRes, opcoesRes, paramRes] = await Promise.all([
    supabase
      .from('vw_obras_indicadores')
      .select(
        'id, codigo, cliente, pm_nome, status, situacao_cronograma, progresso_medio, dias_sem_interacao'
      )
      .order('codigo'),
    supabase
      .from('lista_opcoes')
      .select('id, categoria, valor, ordem, ativo')
      .eq('categoria', 'situacao_cronograma'),
    supabase.from('parametros_alerta').select('chave, valor'),
  ])

  return {
    obras: (obrasRes.data ?? []) as ObraKanban[],
    situacoes: valoresAtivos(
      (opcoesRes.data ?? []) as Opcao[],
      'situacao_cronograma',
      ORDEM_SITUACAO_PADRAO
    ),
    parametros: lerParametros(paramRes.data),
  }
}
