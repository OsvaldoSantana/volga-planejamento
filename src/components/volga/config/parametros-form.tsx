'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { salvarParametros } from '@/app/actions/configuracoes'
import {
  validarParametros,
  type ChaveParametro,
  type Parametros,
} from '@/lib/dominio/alertas'

const GRUPOS: { titulo: string; campos: { chave: ChaveParametro; rotulo: string }[] }[] = [
  {
    titulo: 'Dias sem interação',
    campos: [
      { chave: 'dias_sem_interacao_alerta', rotulo: 'Alerta (amarelo) acima de' },
      { chave: 'dias_sem_interacao_critico', rotulo: 'Crítico (vermelho) acima de' },
    ],
  },
  {
    titulo: 'Dias até a mobilização',
    campos: [
      { chave: 'dias_ate_mobilizacao_alerta', rotulo: 'Alerta (amarelo) faltando até' },
      { chave: 'dias_ate_mobilizacao_critico', rotulo: 'Crítico (vermelho) faltando até' },
    ],
  },
]

export function ParametrosForm({
  parametros,
  descricoes,
  podeEditar,
}: {
  parametros: Parametros
  descricoes: Record<string, string>
  podeEditar: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [valores, setValores] = useState<Record<ChaveParametro, string>>(() =>
    Object.fromEntries(
      Object.entries(parametros).map(([k, v]) => [k, String(v)])
    ) as Record<ChaveParametro, string>
  )

  const numericos = Object.fromEntries(
    Object.entries(valores).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])
  ) as Parametros
  const erros = validarParametros(numericos)
  const mudou = (Object.keys(parametros) as ChaveParametro[]).some(
    (k) => numericos[k] !== parametros[k]
  )

  function salvar() {
    startTransition(async () => {
      const r = await salvarParametros(numericos)
      if (!r.ok) {
        toast.error('Não foi possível salvar', { description: r.erro })
        return
      }
      toast.success('Parâmetros de alerta salvos')
      router.refresh()
    })
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-6 md:grid-cols-2">
        {GRUPOS.map((g) => (
          <fieldset key={g.titulo} className="space-y-3">
            <legend className="text-sm font-semibold text-slate-800 mb-1">
              {g.titulo}
            </legend>
            {g.campos.map((c) => (
              <div key={c.chave} className="flex items-center justify-between gap-3">
                <Label htmlFor={c.chave} className="text-sm text-slate-600 font-normal">
                  <span title={descricoes[c.chave]}>{c.rotulo}</span>
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id={c.chave}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={365}
                    step={1}
                    value={valores[c.chave]}
                    disabled={!podeEditar || pending}
                    onChange={(e) =>
                      setValores((v) => ({ ...v, [c.chave]: e.target.value }))
                    }
                    className="w-20 text-right tabular-nums"
                  />
                  <span className="text-xs text-slate-500">dias</span>
                </div>
              </div>
            ))}
          </fieldset>
        ))}
      </div>

      {erros.length > 0 && (
        <ul className="text-xs text-red-700 space-y-1">
          {erros.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {podeEditar && (
        <div className="flex justify-end">
          <Button onClick={salvar} disabled={pending || !mudou || erros.length > 0}>
            {pending ? 'Salvando…' : 'Salvar parâmetros'}
          </Button>
        </div>
      )}
    </div>
  )
}
