import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  ShoppingBag,
  Package,
  History,
  FileBarChart2,
  Settings,
  RefreshCw,
  Cloud,
  HardDrive,
  Sun,
  Moon,
  Sprout,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
} from 'lucide-react'
import { usePos } from '@/context/PosContext'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/utils/cn'
import { ReceiptModal } from './ReceiptModal'

const NAV_ITEMS = [
  { to: '/', label: 'Kasir', icon: ShoppingBag, end: true },
  { to: '/produk', label: 'Produk', icon: Package, end: false },
  { to: '/riwayat', label: 'Riwayat', icon: History, end: false },
  { to: '/laporan', label: 'Laporan', icon: FileBarChart2, end: false },
  { to: '/pengaturan', label: 'Atur', icon: Settings, end: false },
]

export function PosLayout() {
  const { settings, syncStatus, syncWithSheets, toasts, dismissToast, cartItemCount } = usePos()
  const { theme, toggle } = useTheme()
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false)

  useEffect(() => {
    const isEditableElement = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false
      const tag = el.tagName
      if (tag === 'TEXTAREA') return true
      if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type
        return !['checkbox', 'radio', 'button', 'submit', 'file', 'range', 'color'].includes(type)
      }
      return el.isContentEditable
    }

    const checkViewport = () => {
      const vv = window.visualViewport
      if (vv) {
        const heightDiff = window.innerHeight - vv.height
        if (heightDiff > 140) {
          setIsKeyboardOpen(true)
          return
        }
      }
      setIsKeyboardOpen(isEditableElement(document.activeElement))
    }

    const handleFocusIn = (e: FocusEvent) => {
      if (isEditableElement(e.target)) {
        setIsKeyboardOpen(true)
      }
    }

    const handleFocusOut = () => {
      // Small delay so switching directly between two inputs doesn't flicker the nav bar
      window.setTimeout(() => {
        checkViewport()
      }, 100)
    }

    window.visualViewport?.addEventListener('resize', checkViewport)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', handleFocusOut)

    return () => {
      window.visualViewport?.removeEventListener('resize', checkViewport)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', handleFocusOut)
    }
  }, [])

  return (
    <div className="min-h-screen bg-orbit-bg text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 border-r border-orbit-border bg-orbit-surface z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-orbit-border">
          <div className="w-9 h-9 rounded-xl bg-orbit-primary text-white flex items-center justify-center shadow-sm">
            <Sprout className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-base leading-tight truncate">{settings.storeName}</p>
            <p className="text-xs text-[var(--text-muted)]">Kasir Mini</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-orbit-primary text-white shadow-sm'
                      : 'text-[var(--text-muted)] hover:bg-orbit-surface2 hover:text-[var(--text-primary)]'
                  )
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.to === '/' && cartItemCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-white/20 text-current">
                    {cartItemCount}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="p-3 border-t border-orbit-border space-y-2">
          <button
            type="button"
            onClick={() => void syncWithSheets()}
            disabled={syncStatus.syncing || syncStatus.mode === 'local'}
            className={cn(
              'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium border transition-colors',
              syncStatus.mode === 'sheets'
                ? 'border-orbit-primary/30 bg-orbit-primary/10 text-orbit-primary hover:bg-orbit-primary/15'
                : 'border-orbit-border bg-orbit-surface2 text-[var(--text-muted)]'
            )}
          >
            <span className="flex items-center gap-2">
              {syncStatus.mode === 'sheets' ? (
                <Cloud className="w-4 h-4" />
              ) : (
                <HardDrive className="w-4 h-4" />
              )}
              {syncStatus.mode === 'sheets' ? 'Google Sheets' : 'Mode Lokal'}
            </span>
            {syncStatus.mode === 'sheets' && (
              <RefreshCw className={cn('w-3.5 h-3.5', syncStatus.syncing && 'animate-spin')} />
            )}
          </button>

          <button
            type="button"
            onClick={toggle}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:bg-orbit-surface2 transition-colors"
          >
            <span>Tampilan {theme === 'dark' ? 'Gelap' : 'Terang'}</span>
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        {/* Mobile Sticky Topbar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b border-orbit-border bg-orbit-surface/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-orbit-primary text-white flex items-center justify-center shrink-0">
              <Sprout className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm leading-tight truncate">{settings.storeName}</h1>
              <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                {syncStatus.mode === 'sheets' ? (
                  <>
                    <Cloud className="w-3 h-3 text-orbit-primary" />
                    <span className="text-orbit-primary font-medium">
                      {syncStatus.syncing ? 'Menyinkron...' : 'Online Sheets'}
                    </span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3 h-3" />
                    <span>Mode Lokal</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {syncStatus.mode === 'sheets' && (
              <button
                type="button"
                onClick={() => void syncWithSheets()}
                disabled={syncStatus.syncing}
                aria-label="Sinkronkan Google Sheets"
                className="w-9 h-9 rounded-lg flex items-center justify-center border border-orbit-border bg-orbit-surface2 text-[var(--text-secondary)] active:scale-95"
              >
                <RefreshCw className={cn('w-4 h-4', syncStatus.syncing && 'animate-spin')} />
              </button>
            )}
            <button
              type="button"
              onClick={toggle}
              aria-label="Ganti tema terang atau gelap"
              className="w-9 h-9 rounded-lg flex items-center justify-center border border-orbit-border bg-orbit-surface2 text-[var(--text-secondary)] active:scale-95"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (hidden while virtual keyboard is open) */}
      <nav
        aria-label="Navigasi utama"
        className={cn(
          'lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-orbit-border bg-orbit-surface/95 backdrop-blur-md pb-safe transition-transform duration-150',
          isKeyboardOpen && 'hidden'
        )}
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors relative',
                    isActive ? 'text-orbit-primary' : 'text-[var(--text-muted)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'relative flex items-center justify-center w-10 h-7 rounded-full transition-colors',
                        isActive && 'bg-orbit-primary/15'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                      {item.to === '/' && cartItemCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orbit-primary text-white text-[10px] font-bold flex items-center justify-center">
                          {cartItemCount}
                        </span>
                      )}
                    </span>
                    <span className={cn(isActive && 'font-semibold')}>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Toast Notifications */}
      <div className="fixed top-16 lg:top-4 right-3 left-3 sm:left-auto sm:w-80 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-center gap-2.5 px-3.5 py-3 rounded-xl shadow-lg border text-sm font-medium',
              toast.type === 'success' &&
                'bg-emerald-600 text-white border-emerald-500',
              toast.type === 'error' &&
                'bg-red-600 text-white border-red-500',
              toast.type === 'info' &&
                'bg-slate-800 text-white border-slate-700'
            )}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 shrink-0" />}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-80 hover:opacity-100 p-0.5"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Global 58mm Receipt Preview & Print Modal */}
      <ReceiptModal />
    </div>
  )
}
