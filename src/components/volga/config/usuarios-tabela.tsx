'use client'
import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { atualizarPerfil } from '@/app/actions/configuracoes'
import { PAPEIS, type Papel } from '@/lib/dominio/permissoes'
import type { UsuarioLinha } from '@/lib/queries/config'

const ROTULO_PAPEL: Record<Papel, string> = {
  admin: 'Administrador',
  analista: 'Analista (edita)',
  coordenador: 'Coordenador (lê)',
  leitor: 'Leitor',
}

export function UsuariosTabela({
  usuarios,
  usuarioAtualId,
}: {
  usuarios: UsuarioLinha[]
  usuarioAtualId: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function salvar(u: UsuarioLinha, mudanca: Partial<{ papel: Papel; ativo: boolean }>) {
    startTransition(async () => {
      const r = await atualizarPerfil({
        id: u.id,
        papel: (mudanca.papel ?? u.papel) as Papel,
        ativo: mudanca.ativo ?? u.ativo,
      })
      if (!r.ok) {
        toast.error('Não foi possível salvar', { description: r.erro })
        return
      }
      toast.success(`Perfil de ${u.nome} atualizado`)
      router.refresh()
    })
  }

  if (usuarios.length === 0) {
    return <p className="text-sm text-slate-500">Nenhum usuário cadastrado.</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="px-3 py-2 font-medium">Nome</th>
            <th className="px-3 py-2 font-medium">E-mail</th>
            <th className="px-3 py-2 font-medium">Papel</th>
            <th className="px-3 py-2 font-medium">Acesso</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {usuarios.map((u) => {
            const voce = u.id === usuarioAtualId
            return (
              <tr key={u.id}>
                <td className="px-3 py-2 font-medium text-slate-900">
                  {u.nome}
                  {voce && <span className="ml-1 text-xs text-slate-400">(você)</span>}
                </td>
                <td className="px-3 py-2 text-slate-600">{u.email}</td>
                <td className="px-3 py-2">
                  <select
                    value={u.papel}
                    disabled={pending || voce}
                    onChange={(e) => salvar(u, { papel: e.target.value as Papel })}
                    className="h-8 rounded-md border border-slate-200 bg-white px-2 text-sm"
                    aria-label={`Papel de ${u.nome}`}
                  >
                    {PAPEIS.map((p) => (
                      <option key={p} value={p}>
                        {ROTULO_PAPEL[p]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={u.ativo}
                      disabled={pending || voce}
                      onChange={(e) => salvar(u, { ativo: e.target.checked })}
                    />
                    {u.ativo ? 'Ativo' : 'Bloqueado'}
                  </label>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
