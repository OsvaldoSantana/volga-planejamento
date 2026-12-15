import { redirect } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { ParametrosForm } from '@/components/volga/config/parametros-form'
import { ListaOpcoesEditor } from '@/components/volga/config/lista-opcoes-editor'
import { UsuariosTabela } from '@/components/volga/config/usuarios-tabela'
import { getConfigData } from '@/lib/queries/config'
import { getPerfilAtual } from '@/lib/queries/perfil'
import { podeEscrever } from '@/lib/dominio/permissoes'

export const dynamic = 'force-dynamic'

export default async function ConfigPage() {
  const perfil = await getPerfilAtual()
  if (!perfil) redirect('/login')

  const { opcoes, parametros, descricoes, usuarios } = await getConfigData(perfil)
  const podeEditar = podeEscrever(perfil.papel, perfil.ativo)

  return (
    <div className="p-4 md:p-8 space-y-8 max-w-7xl">
      <header>
        <h1 className="text-2xl font-bold text-[var(--volga-deep)]">Configurações</h1>
        <p className="text-sm text-slate-600 mt-1">
          {podeEditar
            ? 'Listas usadas nos formulários, limites dos alertas e acesso dos usuários.'
            : 'Você pode consultar as configurações; só admin e analista alteram.'}
        </p>
      </header>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Parâmetros de alerta</h2>
          <p className="text-sm text-slate-500">
            Definem quando uma obra fica amarela ou vermelha no Kanban e na lista
            de obras.
          </p>
        </div>
        <Card className="p-5">
          <ParametrosForm
            parametros={parametros}
            descricoes={descricoes}
            podeEditar={podeEditar}
          />
        </Card>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Listas de opções</h2>
          <p className="text-sm text-slate-500">
            A ordem da situação do cronograma é a ordem das colunas do Kanban.
          </p>
        </div>
        <Card className="p-5">
          <ListaOpcoesEditor opcoes={opcoes} podeEditar={podeEditar} />
        </Card>
      </section>

      {usuarios && (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Usuários</h2>
            <p className="text-sm text-slate-500">
              Quem se cadastra entra como leitor. Aqui você libera edição ou
              bloqueia o acesso.
            </p>
          </div>
          <UsuariosTabela usuarios={usuarios} usuarioAtualId={perfil.id} />
        </section>
      )}
    </div>
  )
}
