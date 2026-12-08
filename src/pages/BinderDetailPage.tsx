import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { PiArrowLeft, PiCaretLeft, PiCaretRight, PiPlus } from 'react-icons/pi'
import { clearSlot, db, deleteBinder, placeCard, renameBinder, SLOTS_PER_PAGE } from '../db'
import { CardTile } from '../components/CardTile'
import { CardPicker } from '../components/CardPicker'
import { Dialog } from '../components/Dialog'
import { PageHeader } from '../components/PageHeader'
import { useCards } from '../lib/sets'

export function BinderDetailPage() {
  const id = Number(useParams().id)
  const binder = useLiveQuery(() => db.binders.get(id), [id])
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const [pickSlot, setPickSlot] = useState<number | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [newName, setNewName] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')
  // Hooks must run before any early return, so load the placed cards from whatever the binder holds.
  const placedIds = (binder?.slots ?? []).filter((x): x is string => !!x)
  const { data: cardsById } = useCards(placedIds)

  if (binder === undefined) return <p className="text-muted">Loading…</p>
  if (binder === null || !binder.id) {
    return (
      <div className="panel p-8 text-center">
        <p className="mb-4">That binder doesn’t exist.</p>
        <Link to="/binders" className="btn-primary">Back to binders</Link>
      </div>
    )
  }

  const bid = binder.id
  const start = page * SLOTS_PER_PAGE
  const slots = binder.slots.slice(start, start + SLOTS_PER_PAGE)
  const placed = new Set(binder.slots.filter((s): s is string => !!s))

  async function pick(cardId: string) {
    if (pickSlot === null) return
    try {
      await placeCard(bid, pickSlot, cardId)
      setPickSlot(null)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the card')
    }
  }

  return (
    <>
      <Link to="/binders" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-text">
        <PiArrowLeft aria-hidden /> All binders
      </Link>
      <PageHeader
        title={binder.name}
        intro={`${placed.size} of ${binder.slots.length} slots filled`}
        actions={
          <div className="flex gap-2">
            <button className="btn-quiet" onClick={() => { setNewName(binder.name); setRenaming(true) }}>Rename</button>
            <button className="btn-quiet" onClick={() => setConfirmDelete(true)}>Delete</button>
          </div>
        }
      />
      {error && <p role="alert" className="mb-4 text-sm text-r-mega">{error}</p>}

      <ul className="mx-auto grid max-w-2xl grid-cols-3 gap-3 sm:gap-4" aria-label={`Page ${page + 1}`}>
        {slots.map((cardId, i) => {
          const slot = start + i
          const card = cardId ? cardsById?.get(cardId) : undefined
          return (
            <li key={slot}>
              {card ? (
                <div className="flex flex-col gap-1.5">
                  <CardTile card={card} size="medium" />
                  <button type="button" className="btn-quiet min-h-11 text-xs" onClick={() => clearSlot(bid, slot)} aria-label={`Remove ${card.name} from slot ${i + 1}`}>
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setError(''); setPickSlot(slot) }}
                  aria-label={`Add a card to slot ${i + 1}`}
                  className="grid aspect-[63/88] w-full place-items-center rounded-xl border-2 border-dashed border-line text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  <PiPlus className="text-2xl" aria-hidden />
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <nav aria-label="Binder pages" className="mt-6 flex items-center justify-center gap-4">
        <button className="btn-quiet" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><PiCaretLeft aria-hidden /></button>
        <span className="text-sm text-muted">Page {page + 1} of {binder.pages}</span>
        <button className="btn-quiet" disabled={page >= binder.pages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><PiCaretRight aria-hidden /></button>
      </nav>

      <CardPicker open={pickSlot !== null} placed={placed} onPick={pick} onClose={() => setPickSlot(null)} />

      <Dialog open={renaming} title="Rename binder" onClose={() => setRenaming(false)}>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            try { await renameBinder(bid, newName); setRenaming(false) } catch (err) { setError(err instanceof Error ? err.message : 'Could not rename') }
          }}
        >
          <label className="flex flex-col gap-1 text-sm">Name<input className="field" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} required autoFocus /></label>
          <div className="flex gap-3"><button className="btn-primary" type="submit">Save</button><button type="button" className="btn-quiet" onClick={() => setRenaming(false)}>Cancel</button></div>
        </form>
      </Dialog>

      <Dialog open={confirmDelete} title="Delete this binder?" onClose={() => setConfirmDelete(false)}>
        <p className="mb-4 text-sm text-muted">Your cards stay in your collection. Only the binder layout is removed.</p>
        <div className="flex gap-3">
          <button className="btn-primary" onClick={async () => { await deleteBinder(bid); navigate('/binders') }}>Delete binder</button>
          <button className="btn-quiet" onClick={() => setConfirmDelete(false)}>Cancel</button>
        </div>
      </Dialog>
    </>
  )
}
