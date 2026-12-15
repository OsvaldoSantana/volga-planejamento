import { createClient } from '@/lib/supabase/server'
import { lerParametros, type Parametros } from '@/lib/dominio/alertas'
import type { Opcao } from '@/lib/dominio/opcoes'

export async function getOpcoes(categorias: string[]): Promise<Opcao[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('lista_opcoes')
    .select('id, categoria, valor, ordem, ativo')
    .in('categoria', categorias)
  return (data ?? []) as Opcao[]
}

export async function getParametros(): Promise<Parametros> {
  const supabase = await createClient()
  const { data } = await supabase.from('parametros_alerta').select('chave, valor')
  return lerParametros(data)
}
