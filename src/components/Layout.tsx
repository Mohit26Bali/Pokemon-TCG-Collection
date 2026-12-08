import type { IconType } from 'react-icons'
import { NavLink, Outlet } from 'react-router-dom'
import { PiBooksFill, PiCardsFill, PiChartBarFill, PiGearFill, PiHouseFill, PiPackageFill } from 'react-icons/pi'

interface NavItem {
  to: string
  label: string
  icon: IconType
  end?: boolean
}

const NAV: NavItem[] = [
  { to: '/packs', label: 'Packs', icon: PiPackageFill },
  { to: '/collection', label: 'Collection', icon: PiCardsFill },
  { to: '/binders', label: 'Binders', icon: PiBooksFill },
  { to: '/stats', label: 'Stats', icon: PiChartBarFill },
  { to: '/settings', label: 'Settings', icon: PiGearFill },
]

const HOME: NavItem = { to: '/', label: 'Home', icon: PiHouseFill, end: true }

const link = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors ${
    isActive ? 'bg-raised text-accent' : 'text-muted hover:text-text'
  }`

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <NavLink to="/" className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-bold">
            <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink" aria-hidden>
              <PiCardsFill />
            </span>
            Pack Vault
          </NavLink>
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            {[HOME, ...NAV].map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={link}>
                <n.icon aria-hidden /> {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-8 sm:px-6 md:pb-12">
        <Outlet />
      </main>

      {/* Phones get a bottom tab bar; larger screens use the header. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 backdrop-blur md:hidden"
      >
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-muted'
              }`
            }
          >
            <n.icon className="text-xl" aria-hidden />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
