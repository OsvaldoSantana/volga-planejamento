import { createClient } from '@/lib/supabase/server'
import { lerParametros, type Parametros } from '@/lib/dominio/alertas'
import { ehAdmin } from '@/lib/dominio/permissoes'
import type { Opcao } from '@/lib/dominio/opcoes'
import type { PerfilAtual } from './perfil'

export type ParametroLinha = { chave: string; valor: number; descricao: string | null }

export type UsuarioLinha = {
  id: string
  nome: string
  email: string
  papel: string
  ativo: boolean
  criado_em: string
}

export type ConfigData = {
  opcoes: Opcao[]
  parametros: Parametros
  descricoes: Record<string, string>
  /** Preenchido só para admin (as políticas RLS não deixam os outros lerem). */
  usuarios: UsuarioLinha[] | null
}

export async function getConfigData(perfil: PerfilAtual): Promise<ConfigData> {
  const supabase = await createClient()
  const admin = ehAdmin(perfil.papel, perfil.ativo)

  const [opcoesRes, paramRes, usuariosRes] = await Promise.all([
    supabase
      .from('lista_opcoes')
      .select('id, categoria, valor, ordem, ativo')
      .order('categoria')
      .order('ordem'),
    supabase.from('parametros_alerta').select('chave, valor, descricao'),
    admin
      ? supabase
          .from('profiles')
          .select('id, nome, email, papel, ativo, criado_em')
          .order('nome')
      : Promise.resolve({ data: null }),
  ])

  const linhas = (paramRes.data ?? []) as ParametroLinha[]
  const descricoes: Record<string, string> = {}
  for (const l of linhas) if (l.descricao) descricoes[l.chave] = l.descricao

  return {
    opcoes: (opcoesRes.data ?? []) as Opcao[],
    parametros: lerParametros(linhas),
    descricoes,
    usuarios: admin ? ((usuariosRes.data ?? []) as UsuarioLinha[]) : null,
  }
}
