import { PiBooksFill } from 'react-icons/pi'
import { PageHeader } from '../components/PageHeader'

export function BindersPage() {
  return (
    <>
      <PageHeader title="Binders" intro="Arrange your favourite cards into pages." actions={<button className="btn-primary" disabled>New binder</button>} />
      <div className="panel grid place-items-center gap-3 px-6 py-16 text-center">
        <PiBooksFill className="text-5xl text-muted" aria-hidden />
        <h2 className="text-lg font-semibold">No binders yet</h2>
        <p className="max-w-sm text-sm text-muted">Open a few packs first, then create a binder to show off your best pulls.</p>
      </div>
    </>
  )
}
