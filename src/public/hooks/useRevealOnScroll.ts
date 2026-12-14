import { useEffect, useRef, useState } from 'react'

export function useRevealOnScroll(threshold = 0.12) {
  const ref = useRef<HTMLElement | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setRevealed(true)
      return
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setRevealed(true)
      },
      { threshold },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [threshold])

  return { ref, revealed }
}