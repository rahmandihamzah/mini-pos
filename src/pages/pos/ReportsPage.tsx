import { useMemo, useState } from 'react'
import {
  FileDown,
  FileSpreadsheet,
  TrendingUp,
  Wallet,
  Receipt,
  Coins,
  Trophy,
  Lock,
} from 'lucide-react'
import { usePos } from '@/context/PosContext'
import type { ReportPeriod } from '@/types/pos'
import { formatDateShort, formatRupiah, toDateInputValue } from '@/utils/format'
import {
  computeReportSummary,
  downloadDatabaseXlsx,
  downloadReportPdf,
} from '@/utils/exportReport'
import { cn } from '@/utils/cn'

const PERIOD_OPTIONS: { id: ReportPeriod; label: string }[] = [
  { id: 'daily', label: 'Hari Ini' },
  { id: 'weekly', label: 'Minggu Ini' },
  { id: 'monthly', label: 'Bulan Ini' },
  { id: 'yearly', label: 'Tahun Ini' },
  { id: 'custom', label: 'Rentang Tanggal' },
]

function getPeriodRange(
  period: ReportPeriod,
  customStart: string,
  customEnd: string
): { start: Date; end: Date; label: string } {
  const now = new Date()
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  if (period === 'daily') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    return { start, end: endOfToday, label: `Harian (${formatDateShort(start.toISOString())})` }
  }

  if (period === 'weekly') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0)
    return {
      start,
      end: endOfToday,
      label: `Mingguan (${formatDateShort(start.toISOString())} - ${formatDateShort(endOfToday.toISOString())})`,
    }
  }

  if (period === 'monthly') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    const monthName = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    return { start, end: endOfToday, label: `Bulanan (${monthName})` }
  }

  if (period === 'yearly') {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0)
    return { start, end: endOfToday, label: `Tahunan (${now.getFullYear()})` }
  }

  // custom
  const start = customStart
    ? new Date(`${customStart}T00:00:00`)
    : new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
  const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfToday
  return {
    start,
    end,
    label: `${formatDateShort(start.toISOString())} - ${formatDateShort(end.toISOString())}`,
  }
}

export function ReportsPage() {
  const { transactions, products, settings, showToast } = usePos()

  const [period, setPeriod] = useState<ReportPeriod>('daily')
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date()
    d.setDate(1)
    return toDateInputValue(d)
  })
  const [customEnd, setCustomEnd] = useState(() => toDateInputValue(new Date()))

  // Optional PIN lock
  const [pinInput, setPinInput] = useState('')
  const [unlocked, setUnlocked] = useState(false)

  const range = useMemo(
    () => getPeriodRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  )

  const periodTransactions = useMemo(() => {
    const startMs = range.start.getTime()
    const endMs = range.end.getTime()
    return transactions.filter(tx => {
      const t = new Date(tx.createdAt).getTime()
      return t >= startMs && t <= endMs
    })
  }, [transactions, range])

  const summary = useMemo(
    () => computeReportSummary(periodTransactions),
    [periodTransactions]
  )

  if (settings.reportPinEnabled && !unlocked) {
    return (
      <div className="max-w-sm mx-auto mt-10 rounded-2xl border border-orbit-border bg-orbit-surface p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-orbit-primary/10 text-orbit-primary flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-base">Halaman Laporan Terkunci</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Masukkan PIN Owner untuk melihat omzet & laba bersih.
          </p>
        </div>
        <form
          onSubmit={e => {
            e.preventDefault()
            if (pinInput === settings.reportPin) {
              setUnlocked(true)
              setPinInput('')
            } else {
              showToast('PIN salah', 'error')
            }
          }}
          className="space-y-3"
        >
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={e => setPinInput(e.target.value)}
            placeholder="Masukkan PIN"
            className="w-full h-12 text-center tracking-widest text-lg font-bold rounded-xl border border-orbit-border bg-orbit-surface2 focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-orbit-primary text-white font-semibold text-sm"
          >
            Buka Laporan
          </button>
        </form>
      </div>
    )
  }

  const handleDownloadPdf = () => {
    downloadReportPdf({
      settings,
      periodLabel: range.label,
      transactions: periodTransactions,
      summary,
    })
    showToast('Laporan PDF berhasil diunduh!')
  }

  const handleDownloadXlsx = () => {
    downloadDatabaseXlsx({
      settings,
      products,
      transactions: periodTransactions,
      filenamePrefix: `laporan-${period}`,
    })
    showToast('File Excel (.xlsx) berhasil diunduh!')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold">Laporan Penjualan</h1>
          <p className="text-xs text-[var(--text-muted)]">{range.label}</p>
        </div>

        {/* One-Click Export Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="flex-1 sm:flex-initial h-11 px-4 rounded-xl bg-orbit-primary text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-orbit-primary-light active:scale-95"
          >
            <FileDown className="w-4 h-4" />
            Unduh PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadXlsx}
            className="h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-orbit-surface2 active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            .xlsx
          </button>
        </div>
      </div>

      {/* Period Selector Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {PERIOD_OPTIONS.map(opt => {
          const active = period === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={cn(
                'shrink-0 h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-colors',
                active
                  ? 'bg-orbit-primary text-white border-orbit-primary shadow-xs'
                  : 'bg-orbit-surface text-[var(--text-muted)] border-orbit-border hover:border-orbit-border2'
              )}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Custom Date Range Pickers */}
      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-orbit-border bg-orbit-surface p-3.5">
          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-orbit-border bg-orbit-surface2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-orbit-border bg-orbit-surface2 text-sm"
            />
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
            <Wallet className="w-4 h-4 text-orbit-primary" />
            Total Omzet
          </div>
          <p className="font-bold text-base sm:text-lg text-orbit-primary">
            {formatRupiah(summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            Laba Bersih
          </div>
          <p className="font-bold text-base sm:text-lg text-emerald-600 dark:text-emerald-400">
            {formatRupiah(summary.netProfit)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Margin {summary.profitMarginPct.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
            <Coins className="w-4 h-4 text-amber-600" />
            Total Modal (HPP)
          </div>
          <p className="font-bold text-base sm:text-lg">{formatRupiah(summary.totalCost)}</p>
        </div>

        <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium">
            <Receipt className="w-4 h-4 text-blue-600" />
            Transaksi
          </div>
          <p className="font-bold text-base sm:text-lg">{summary.transactionCount}</p>
          {summary.totalDiscount > 0 && (
            <p className="text-[11px] text-[var(--text-muted)]">
              Diskon: {formatRupiah(summary.totalDiscount)}
            </p>
          )}
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-3">
        <h2 className="font-bold text-sm">Rekap Metode Pembayaran</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {(['Tunai', 'QRIS', 'Transfer'] as const).map(method => {
            const stat = summary.byPaymentMethod[method]
            return (
              <div
                key={method}
                className="rounded-xl bg-orbit-surface2/80 border border-orbit-border p-3"
              >
                <p className="text-xs font-semibold text-[var(--text-muted)]">{method}</p>
                <p className="font-bold text-sm mt-1 truncate">{formatRupiah(stat.total)}</p>
                <p className="text-[11px] text-[var(--text-subtle)]">{stat.count}x</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          <h2 className="font-bold text-sm">Produk Terlaris</h2>
        </div>

        {summary.topProducts.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center">
            Belum ada penjualan pada periode ini.
          </p>
        ) : (
          <div className="divide-y divide-orbit-border">
            {summary.topProducts.slice(0, 10).map((item, idx) => (
              <div
                key={item.productId || item.productName}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-orbit-primary/10 text-orbit-primary font-bold text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{item.productName}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Terjual {item.qtySold} {item.unit} • Laba{' '}
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        {formatRupiah(item.profit)}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="font-bold text-sm shrink-0">{formatRupiah(item.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
