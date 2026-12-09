import { useMemo, useState } from 'react'
import { Search, Printer, Calendar, Receipt } from 'lucide-react'
import { usePos } from '@/context/PosContext'
import { formatDateTime, formatRupiah } from '@/utils/format'
import { cn } from '@/utils/cn'

export function HistoryPage() {
  const { transactions, setActiveReceipt } = usePos()
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return transactions.filter(tx => {
      const matchDate = !dateFilter || tx.createdAt.slice(0, 10) === dateFilter
      const matchQuery =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.paymentMethod.toLowerCase().includes(q) ||
        (tx.note && tx.note.toLowerCase().includes(q)) ||
        tx.items.some(i => i.productName.toLowerCase().includes(q))
      return matchDate && matchQuery
    })
  }, [transactions, search, dateFilter])

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, tx) => sum + tx.total, 0),
    [filtered]
  )

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg sm:text-xl font-bold">Riwayat Transaksi</h1>
        <p className="text-xs text-[var(--text-muted)]">
          {filtered.length} transaksi • Total {formatRupiah(filteredTotal)}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari no. struk, produk, catatan..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
        </div>
        <div className="relative sm:w-48">
          <Calendar className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            aria-label="Filter tanggal transaksi"
            className="w-full h-11 pl-10 pr-3 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-10 text-center space-y-2">
          <Receipt className="w-10 h-10 mx-auto text-[var(--text-subtle)]" />
          <p className="font-semibold text-sm">Belum ada transaksi</p>
          <p className="text-xs text-[var(--text-muted)]">
            Transaksi yang tersimpan dari halaman Kasir akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(tx => (
            <div
              key={tx.id}
              className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-xs sm:text-sm">{tx.id}</span>
                    <span
                      className={cn(
                        'text-[11px] font-semibold px-2 py-0.5 rounded-md',
                        tx.paymentMethod === 'Tunai'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : tx.paymentMethod === 'QRIS'
                            ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
                            : 'bg-purple-500/10 text-purple-700 dark:text-purple-400'
                      )}
                    >
                      {tx.paymentMethod}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {formatDateTime(tx.createdAt)}
                    {tx.note && ` • ${tx.note}`}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-bold text-base text-orbit-primary">
                    {formatRupiah(tx.total)}
                  </p>
                  {tx.discountAmount > 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                      Diskon {formatRupiah(tx.discountAmount)}
                    </p>
                  )}
                </div>
              </div>

              {/* Items preview */}
              <div className="rounded-xl bg-orbit-surface2/70 p-2.5 space-y-1 text-xs">
                {tx.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex justify-between gap-2">
                    <span className="truncate text-[var(--text-secondary)]">
                      {item.quantity} {item.unit} × {item.productName}
                    </span>
                    <span className="font-medium shrink-0">
                      {formatRupiah(item.sellPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  Laba: {formatRupiah(tx.profit)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveReceipt(tx)}
                  className="h-9 px-3.5 rounded-xl bg-orbit-primary/10 text-orbit-primary font-semibold text-xs flex items-center gap-1.5 hover:bg-orbit-primary/15 active:scale-95"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Ulang 58mm
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
