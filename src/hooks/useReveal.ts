import { useEffect, useRef } from 'react'

/**
 * Fades elements marked data-reveal in as they scroll into view. Attach the returned ref to a
 * container; every [data-reveal] inside it is revealed once, with a small stagger from --d.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const items = [...root.querySelectorAll<HTMLElement>('[data-reveal]')]
    if (!('IntersectionObserver' in window)) {
      items.forEach((i) => (i.dataset.visible = 'true'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            ;(e.target as HTMLElement).dataset.visible = 'true'
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15 },
    )
    items.forEach((i) => io.observe(i))
    return () => io.disconnect()
  }, [])
  return ref
}
