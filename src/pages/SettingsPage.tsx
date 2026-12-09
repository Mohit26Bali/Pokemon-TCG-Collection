import { useRef, useState, type ChangeEvent } from 'react'
import { Dialog } from '../components/Dialog'
import { PageHeader } from '../components/PageHeader'
import { resetCollection } from '../db'
import { backupFileName, exportBackup, importBackup, MAX_BACKUP_BYTES, parseBackup, summarize, type Backup, type BackupSummary } from '../db/backup'
import { setEffects, useEffectsSetting } from '../hooks/useEffectsSetting'
import { setTheme, THEMES, useTheme } from '../hooks/useTheme'

export function SettingsPage() {
  const effects = useEffectsSetting()
  const theme = useTheme()
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [backupMessage, setBackupMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [pending, setPending] = useState<{ backup: Backup; summary: BackupSummary; notes: string[]; current: BackupSummary } | null>(null)

  async function doExport() {
    const backup = await exportBackup()
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName()
    a.click()
    URL.revokeObjectURL(url)
    const s = summarize(backup)
    setBackupMessage({ kind: 'ok', text: `Saved ${s.cards} cards, ${s.packs} packs and ${s.binders} binders to ${a.download}.` })
  }

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so choosing the same file again still fires
    if (!file) return
    setBackupMessage(null)
    if (file.size > MAX_BACKUP_BYTES) return setBackupMessage({ kind: 'error', text: 'That file is too large to be a Pack Vault backup.' })
    const result = parseBackup(await file.text())
    if (!result.ok) return setBackupMessage({ kind: 'error', text: result.error })
    setPending({ backup: result.backup, summary: result.summary, notes: result.notes, current: summarize(await exportBackup()) })
  }

  async function confirmImport() {
    if (!pending) return
    try {
      await importBackup(pending.backup)
      setBackupMessage({ kind: 'ok', text: `Restored ${pending.summary.cards} cards, ${pending.summary.packs} packs and ${pending.summary.binders} binders.` })
    } catch {
      setBackupMessage({ kind: 'error', text: 'Something went wrong restoring the backup. Nothing was changed.' })
    }
    setPending(null)
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-4">
        <section className="panel p-5">
          <fieldset>
            <legend className="mb-1 font-semibold">Colour theme</legend>
            <p className="mb-3 text-sm text-muted">Pick the accent colour. It changes straight away and is remembered.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {THEMES.map((t) => (
                <label
                  key={t.id}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-4 transition-colors hover:bg-raised has-[:checked]:border-accent has-[:checked]:bg-raised has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                >
                  <input type="radio" name="theme" value={t.id} className="sr-only" checked={theme === t.id} onChange={() => setTheme(t.id)} />
                  <span className="size-6 shrink-0 rounded-full border-2 border-white/30" style={{ background: t.swatch }} aria-hidden />
                  <span className="text-sm font-medium">{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reveal effects</h2>
          <p className="mb-3 text-sm text-muted">Glows, shimmers and bursts for rare cards. They stay off if your system asks for reduced motion.</p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={effects} onChange={(e) => setEffects(e.target.checked)} /> Play rarity effects
          </label>
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Backup and restore</h2>
          <p className="mb-3 text-sm text-muted">
            Your collection lives only in this browser. Save a backup file to keep it safe, or to move it to another browser or computer.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={doExport}>Save a backup</button>
            <button type="button" className="btn-quiet" onClick={() => fileInput.current?.click()}>Restore from a backup…</button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Backup file" onChange={onPickFile} />
          </div>
          {backupMessage && (
            <p role={backupMessage.kind === 'error' ? 'alert' : 'status'} className={`mt-3 text-sm ${backupMessage.kind === 'error' ? 'text-r-mega' : 'text-r-double'}`}>
              {backupMessage.text}
            </p>
          )}
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reset collection</h2>
          <p className="mb-3 text-sm text-muted">Removes your pulled cards, binders and pack history from this browser. This can’t be undone.</p>
          {!confirming ? (
            <button className="btn-quiet" onClick={() => { setConfirming(true); setDone(false) }}>Reset collection</button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn-primary" onClick={async () => { await resetCollection(); setConfirming(false); setDone(true) }}>Yes, delete everything</button>
              <button className="btn-quiet" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}
          {done && <p role="status" className="mt-3 text-sm text-r-double">Collection cleared.</p>}
        </section>
      </div>
      <Dialog open={pending !== null} title="Replace your collection?" onClose={() => setPending(null)}>
        {pending && (
          <>
            <p className="mb-4 text-sm text-muted">
              Restoring replaces everything in this browser with the backup. Save a backup first if you want to keep what you have now.
            </p>
            <table className="mb-4 w-full text-sm">
              <thead>
                <tr className="text-muted">
                  <th scope="col" className="py-1 text-left font-medium"><span className="sr-only">Count</span></th>
                  <th scope="col" className="py-1 text-right font-medium">Now</th>
                  <th scope="col" className="py-1 pl-6 text-right font-medium text-text">Backup</th>
                </tr>
              </thead>
              <tbody>
                {([['Cards', 'cards'], ['Different cards', 'uniqueCards'], ['Packs opened', 'packs'], ['Binders', 'binders']] as const).map(([label, k]) => (
                  <tr key={k}>
                    <th scope="row" className="py-1 text-left font-normal text-muted">{label}</th>
                    <td className="py-1 text-right text-muted">{pending.current[k]}</td>
                    <td className="py-1 pl-6 text-right font-medium">{pending.summary[k]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pending.notes.map((n) => <p key={n} className="mb-2 text-sm text-r-special">{n}</p>)}
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={confirmImport}>Replace my collection</button>
              <button type="button" className="btn-quiet" onClick={() => setPending(null)}>Cancel</button>
            </div>
          </>
        )}
      </Dialog>
    </>
  )
}
