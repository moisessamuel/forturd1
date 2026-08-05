'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Eye, ExternalLink, Loader2, AlertCircle } from 'lucide-react'

interface ComprobanteModalProps {
  comprobanteUrl: string
  triggerSize?: 'sm' | 'default'
}

export function ComprobanteModal({ comprobanteUrl, triggerSize = 'sm' }: ComprobanteModalProps) {
  const [imgState, setImgState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [open, setOpen] = useState(false)

  const apiUrl = `/api/file?filepath=${encodeURIComponent(comprobanteUrl)}`

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen) {
      // Reset state each time modal opens so it retries
      setImgState('loading')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size={triggerSize}>
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Comprobante de Pago</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3">
          {/* Loading state */}
          {imgState === 'loading' && (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-border bg-muted">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span className="text-sm">Cargando comprobante...</span>
              </div>
            </div>
          )}

          {/* Error state */}
          {imgState === 'error' && (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-destructive/50 bg-destructive/10">
              <div className="flex flex-col items-center gap-2 text-destructive">
                <AlertCircle className="h-8 w-8" />
                <span className="text-sm font-medium">No se pudo cargar el comprobante.</span>
                <span className="text-xs text-muted-foreground">Verifique que el archivo exista en el sistema.</span>
              </div>
            </div>
          )}

          {/* Image — hidden while loading or on error */}
          <img
            src={apiUrl}
            alt="Comprobante de pago"
            className={`w-full rounded-lg object-contain transition-opacity duration-300 ${
              imgState === 'loaded' ? 'opacity-100' : 'hidden'
            }`}
            style={{ maxHeight: '70vh' }}
            onLoad={() => setImgState('loaded')}
            onError={() => setImgState('error')}
          />

          {/* Open full screen link */}
          {imgState !== 'error' && (
            <a
              href={apiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-blue-400 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir en pantalla completa
            </a>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
