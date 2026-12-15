'use client'
import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { LinksNavegacao, Marca, Versao } from '@/components/volga/sidebar'

// Botão de menu que só aparece no celular e abre o menu por cima da tela.
export function MenuCelular() {
  const [aberto, setAberto] = useState(false)

  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden -ml-2"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0 gap-0 bg-white">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">
          Navegação entre as telas do Planejamento
        </SheetDescription>
        <Marca />
        <LinksNavegacao aoNavegar={() => setAberto(false)} />
        <Versao />
      </SheetContent>
    </Sheet>
  )
}
