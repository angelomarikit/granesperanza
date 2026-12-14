import { useEffect } from 'react'
import { X } from 'lucide-react'

export function GalleryLightbox({
  src,
  alt,
  onClose,
}: {
  src: string | null
  alt: string
  onClose: () => void
}) {
  useEffect(() => {
    if (!src) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [src, onClose])

  if (!src) return null

  return (
    <dialog
      open
      className="public-booking-dialog public-booking-dialog--wide max-h-[92dvh] w-[min(calc(100%-2rem),56rem)] border-0 bg-transparent p-0 shadow-none"
      onClick={onClose}
      aria-label="Enlarged photograph"
    >
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-2 top-2 z-10 rounded-full bg-[var(--color-espresso)]/80 p-2 text-white"
          aria-label="Close gallery"
        >
          <X className="h-5 w-5" />
        </button>
        <img
          src={src}
          alt={alt}
          className="max-h-[85dvh] w-full rounded-[10px] object-contain"
        />
      </div>
    </dialog>
  )
}