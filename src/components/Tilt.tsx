import type { CSSProperties, PointerEvent, ReactNode } from 'react'

interface Props {
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Maximum tilt in degrees. */
  max?: number
}

/**
 * Tilts its content towards the mouse and sweeps a soft glare across it.
 * Mouse only: touch and pen skip it, and the CSS turns it off for reduced motion.
 */
export function Tilt({ children, className = '', style, max = 12 }: Props) {
  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${((0.5 - y) * 2 * max).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x - 0.5) * 2 * max).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
  }

  function leave(e: PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget
    for (const v of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(v)
  }

  return (
    <div className={`tilt relative ${className}`} style={style} onPointerMove={move} onPointerLeave={leave}>
      {children}
      <span className="tilt-glare" aria-hidden />
    </div>
  )
}
