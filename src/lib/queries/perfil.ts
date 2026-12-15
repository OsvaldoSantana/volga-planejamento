import { createClient } from '@/lib/supabase/server'

export type PerfilAtual = {
  id: string
  nome: string
  papel: string
  ativo: boolean
}

/** Perfil de quem está logado, ou null sem sessão. */
export async function getPerfilAtual(): Promise<PerfilAtual | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('nome, papel, ativo')
    .eq('id', user.id)
    .single()

  return {
    id: user.id,
    nome: data?.nome ?? user.email ?? 'Usuário',
    papel: data?.papel ?? 'leitor',
    ativo: data?.ativo ?? false,
  }
}
