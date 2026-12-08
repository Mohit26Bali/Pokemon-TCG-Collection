import type { ReactNode } from 'react'

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 max-w-xl text-muted">{intro}</p>}
      </div>
      {actions}
    </div>
  )
}
