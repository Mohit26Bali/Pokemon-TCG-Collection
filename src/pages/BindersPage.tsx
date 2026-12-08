import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { PiBooksFill } from 'react-icons/pi'
import { PageHeader } from '../components/PageHeader'
import { Dialog } from '../components/Dialog'
import { createBinder, db } from '../db'

export function BindersPage() {
  const binders = useLiveQuery(() => db.binders.orderBy('createdAt').reverse().toArray(), [])
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [pages, setPages] = useState(4)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const id = await createBinder(name, pages)
      setCreating(false)
      setName('')
      navigate(`/binders/${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the binder')
    }
  }

  return (
    <>
      <PageHeader
        title="Binders"
        intro="Arrange your favourite cards into pages."
        actions={<button className="btn-primary" onClick={() => { setError(''); setCreating(true) }}>New binder</button>}
      />

      {binders && binders.length === 0 && (
        <div className="panel grid place-items-center gap-3 px-6 py-16 text-center">
          <PiBooksFill className="text-5xl text-muted" aria-hidden />
          <h2 className="text-lg font-semibold">No binders yet</h2>
          <p className="max-w-sm text-sm text-muted">Open a few packs, then create a binder to show off your best pulls.</p>
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {binders?.map((b) => {
          const filled = b.slots.filter(Boolean).length
          return (
            <li key={b.id}>
              <Link to={`/binders/${b.id}`} className="panel flex flex-col gap-1 p-5 transition-colors hover:border-accent">
                <span className="text-lg font-semibold">{b.name}</span>
                <span className="text-sm text-muted">{b.pages} pages · {filled} of {b.slots.length} slots filled</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <Dialog open={creating} title="New binder" onClose={() => setCreating(false)}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Name
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required autoFocus />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Pages (9 cards each)
            <input className="field" type="number" min={1} max={30} value={pages} onChange={(e) => setPages(Number(e.target.value))} required />
          </label>
          {error && <p role="alert" className="text-sm text-r-mega">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Create binder</button>
            <button type="button" className="btn-quiet" onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
