import { Link, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'

const NAV_LINKS = [
  { to: '/emner', label: 'Emner' },
  { to: '/politikere', label: 'Politikere' },
  { to: '/om', label: 'Om' },
] as const

export function Navigation() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const routerState = useRouterState()
  const currentPath = routerState.location.pathname

  return (
    <nav className="border-b border-primary-100 bg-white" aria-label="Hovednavigation">
      <div className="mx-auto flex max-w-[var(--container-max)] items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="text-xl font-bold text-primary-900 hover:text-primary-700">
          Demokrati OS
        </Link>

        {/* Desktop nav */}
        <div className="hidden gap-6 sm:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-medium transition-colors ${
                currentPath.startsWith(link.to)
                  ? 'text-primary-900'
                  : 'text-primary-500 hover:text-primary-700'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="sm:hidden p-2 text-primary-600"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Luk menu' : 'Åbn menu'}
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-primary-100 px-4 py-2 sm:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`block py-2 text-sm font-medium ${
                currentPath.startsWith(link.to)
                  ? 'text-primary-900'
                  : 'text-primary-500'
              }`}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  )
}
