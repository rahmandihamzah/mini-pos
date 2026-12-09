import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  X,
  Plus,
  Minus,
  Trash2,
  Banknote,
  QrCode,
  Building2,
  Tag,
  ChevronRight,
  AlertTriangle,
  ReceiptText,
  Printer,
} from 'lucide-react'
import { usePos } from '@/context/PosContext'
import type { DiscountType, PaymentMethod, Product } from '@/types/pos'
import { formatRupiah } from '@/utils/format'
import { cn } from '@/utils/cn'

export function CashierPage() {
  const {
    products,
    cart,
    cartSubtotal,
    cartItemCount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    checkout,
  } = usePos()

  const [search, setSearch] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isMobileCheckoutOpen, setIsMobileCheckoutOpen] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  // Payment / Checkout state
  const [discountType, setDiscountType] = useState<DiscountType>('nominal')
  const [discountInput, setDiscountInput] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai')
  const [cashInput, setCashInput] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Close search dropdown when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  // Only show search results when user types a query
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return products
      .filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.unit.toLowerCase().includes(q)
      )
      .slice(0, 10)
  }, [products, search])

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>()
    cart.forEach(item => map.set(item.productId, item.quantity))
    return map
  }, [cart])

  const discountValue = Number(discountInput) || 0
  const discountAmount = useMemo(() => {
    if (discountValue <= 0) return 0
    if (discountType === 'percent') {
      return Math.min(
        cartSubtotal,
        Math.round((cartSubtotal * Math.min(100, discountValue)) / 100)
      )
    }
    return Math.min(cartSubtotal, Math.round(discountValue))
  }, [cartSubtotal, discountType, discountValue])

  const grandTotal = Math.max(0, cartSubtotal - discountAmount)
  const amountPaid = paymentMethod === 'Tunai' ? Number(cashInput) || 0 : grandTotal
  const changeAmount = amountPaid - grandTotal

  const quickCashOptions = useMemo(() => {
    if (grandTotal <= 0) return []
    const set = new Set<number>([grandTotal])
    const rounds = [10000, 20000, 50000, 100000, 200000, 500000]
    for (const r of rounds) {
      if (r > grandTotal) set.add(r)
    }
    const nextTenK = Math.ceil(grandTotal / 10000) * 10000
    if (nextTenK > grandTotal) set.add(nextTenK)
    const nextFiftyK = Math.ceil(grandTotal / 50000) * 50000
    if (nextFiftyK > grandTotal) set.add(nextFiftyK)
    return Array.from(set)
      .sort((a, b) => a - b)
      .slice(0, 4)
  }, [grandTotal])

  const resetPaymentFields = () => {
    setDiscountInput('')
    setDiscountType('nominal')
    setPaymentMethod('Tunai')
    setCashInput('')
    setNote('')
  }

  const handleSelectProduct = (product: Product) => {
    if (product.stock <= 0) return
    addToCart(product)
    setSearch('')
    setIsSearchFocused(false)
    searchInputRef.current?.focus()
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchResults.length > 0) {
      const firstAvailable = searchResults.find(p => p.stock > 0)
      if (firstAvailable) {
        e.preventDefault()
        handleSelectProduct(firstAvailable)
      }
    } else if (e.key === 'Escape') {
      setIsSearchFocused(false)
    }
  }

  const openMobileCheckout = () => {
    if (!cashInput) {
      setCashInput(String(grandTotal))
    }
    setIsMobileCheckoutOpen(true)
  }

  const handleCompleteCheckout = async () => {
    if (submitting || cart.length === 0) return
    if (paymentMethod === 'Tunai' && amountPaid < grandTotal) return
    setSubmitting(true)
    try {
      const tx = await checkout({
        discountType,
        discountValue,
        paymentMethod,
        amountPaid,
        note,
      })
      if (tx) {
        setIsMobileCheckoutOpen(false)
        resetPaymentFields()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const showDropdown = isSearchFocused && search.trim().length > 0

  const renderPaymentControls = () => (
    <div className="space-y-4">
      {/* Discount */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5" />
          Diskon (Opsional)
        </label>
        <div className="flex gap-2">
          <div className="inline-flex rounded-xl border border-orbit-border bg-orbit-surface2 p-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDiscountType('nominal')
                setDiscountInput('')
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                discountType === 'nominal'
                  ? 'bg-orbit-surface text-orbit-primary shadow-xs'
                  : 'text-[var(--text-muted)]'
              )}
            >
              Rp
            </button>
            <button
              type="button"
              onClick={() => {
                setDiscountType('percent')
                setDiscountInput('')
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                discountType === 'percent'
                  ? 'bg-orbit-surface text-orbit-primary shadow-xs'
                  : 'text-[var(--text-muted)]'
              )}
            >
              %
            </button>
          </div>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={discountType === 'percent' ? 100 : cartSubtotal}
            value={discountInput}
            onChange={e => setDiscountInput(e.target.value)}
            placeholder={discountType === 'percent' ? 'Contoh: 5 (%)' : 'Contoh: 5000'}
            className="flex-1 h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
        </div>
      </div>

      {/* Payment Method */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-[var(--text-muted)] block">
          Metode Pembayaran
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'Tunai', label: 'Tunai', icon: Banknote },
              { id: 'QRIS', label: 'QRIS', icon: QrCode },
              { id: 'Transfer', label: 'Transfer', icon: Building2 },
            ] as const
          ).map(method => {
            const Icon = method.icon
            const active = paymentMethod === method.id
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setPaymentMethod(method.id)}
                className={cn(
                  'h-11 rounded-xl border font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors',
                  active
                    ? 'border-orbit-primary bg-orbit-primary/10 text-orbit-primary'
                    : 'border-orbit-border bg-orbit-surface text-[var(--text-muted)]'
                )}
              >
                <Icon className="w-4 h-4" />
                {method.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Cash Input */}
      {paymentMethod === 'Tunai' && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--text-muted)] block">
            Uang Diterima (Rp)
          </label>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={cashInput}
            onChange={e => setCashInput(e.target.value)}
            placeholder={grandTotal > 0 ? String(grandTotal) : '0'}
            className="w-full h-12 px-4 rounded-xl border border-orbit-border bg-orbit-surface text-lg font-bold focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
          {quickCashOptions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickCashOptions.map((amt, idx) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashInput(String(amt))}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-orbit-border bg-orbit-surface2 hover:border-orbit-primary hover:text-orbit-primary active:scale-95"
                >
                  {idx === 0 ? 'Uang Pas' : formatRupiah(amt)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Optional Note */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-[var(--text-muted)] block">
          Catatan Pembeli (Opsional)
        </label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Contoh: Pak Budi / Kelompok Tani"
          className="w-full h-10 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
        />
      </div>

      {/* Summary Box */}
      <div className="rounded-xl bg-orbit-surface2 p-3.5 space-y-1.5 border border-orbit-border">
        <div className="flex justify-between text-xs sm:text-sm text-[var(--text-muted)]">
          <span>Subtotal</span>
          <span>{formatRupiah(cartSubtotal)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-xs sm:text-sm text-amber-600 dark:text-amber-400">
            <span>Diskon</span>
            <span>-{formatRupiah(discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between text-base sm:text-lg font-bold pt-1.5 border-t border-orbit-border">
          <span>Total Bayar</span>
          <span className="text-orbit-primary">{formatRupiah(grandTotal)}</span>
        </div>
        {paymentMethod === 'Tunai' && cart.length > 0 && (
          <div
            className={cn(
              'flex justify-between text-sm font-semibold pt-1',
              changeAmount >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            )}
          >
            <span>{changeAmount >= 0 ? 'Kembalian' : 'Uang Kurang'}</span>
            <span>{formatRupiah(Math.abs(changeAmount))}</span>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={
          submitting ||
          cart.length === 0 ||
          (paymentMethod === 'Tunai' && amountPaid < grandTotal)
        }
        onClick={() => void handleCompleteCheckout()}
        className="w-full h-12 rounded-xl bg-orbit-primary text-white font-bold text-sm sm:text-base shadow-md hover:bg-orbit-primary-light disabled:opacity-40 disabled:pointer-events-none active:scale-[0.99] transition-all flex items-center justify-center gap-2"
      >
        <Printer className="w-4 h-4" />
        {submitting ? 'Menyimpan...' : 'Bayar & Cetak Struk 58mm'}
      </button>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Digital Cash Register Display Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 dark:from-emerald-800 dark:to-emerald-950 text-white p-4 sm:p-5 shadow-sm flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">
            Total Tagihan
          </p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 tabular-nums">
            {formatRupiah(grandTotal)}
          </p>
          {discountAmount > 0 && (
            <p className="text-[11px] text-emerald-200 mt-1">
              Diskon -{formatRupiah(discountAmount)}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            {cartItemCount} barang
          </span>
          <button
            type="button"
            disabled={cartItemCount === 0}
            onClick={openMobileCheckout}
            className="lg:hidden h-9 px-3.5 rounded-xl bg-white text-emerald-800 font-bold text-xs flex items-center gap-1 shadow-xs hover:bg-emerald-50 active:scale-95 disabled:opacity-45 disabled:pointer-events-none transition-all"
          >
            <span>Bayar</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Cashier Grid: Left = Search + Active Cart, Right = Desktop Payment Register */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Search Input with Instant Autocomplete Dropdown */}
          <div ref={searchContainerRef} className="relative z-20">
            <Search className="w-5 h-5 text-orbit-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onFocus={() => setIsSearchFocused(true)}
              onChange={e => {
                setSearch(e.target.value)
                setIsSearchFocused(true)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari produk..."
              autoComplete="off"
              className="w-full h-13 pl-11 pr-10 rounded-2xl border-2 border-orbit-primary/40 bg-orbit-surface text-base placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-orbit-primary focus:ring-4 focus:ring-orbit-primary/15 shadow-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  searchInputRef.current?.focus()
                }}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-orbit-surface2"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Dropdown Hasil Pencarian */}
            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-2xl border border-orbit-border bg-orbit-surface shadow-xl overflow-hidden max-h-80 overflow-y-auto divide-y divide-orbit-border">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-sm text-[var(--text-muted)]">
                    Produk &ldquo;{search}&rdquo; tidak ditemukan.
                  </div>
                ) : (
                  searchResults.map(product => {
                    const isOut = product.stock <= 0
                    const isLow = !isOut && product.stock <= product.minStock
                    const inCartQty = cartQtyMap.get(product.id) ?? 0

                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={isOut}
                        onClick={() => handleSelectProduct(product)}
                        className={cn(
                          'w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors',
                          isOut
                            ? 'opacity-50 cursor-not-allowed bg-orbit-surface2/40'
                            : 'hover:bg-orbit-primary/5 active:bg-orbit-primary/10'
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm truncate">{product.name}</p>
                            {inCartQty > 0 && (
                              <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-orbit-primary text-white">
                                Di kasir: {inCartQty}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5">
                            <span>{product.category}</span>
                            <span>•</span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 font-medium',
                                isOut
                                  ? 'text-red-600 dark:text-red-400'
                                  : isLow
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : ''
                              )}
                            >
                              {isLow && <AlertTriangle className="w-3 h-3" />}
                              {isOut ? 'Stok Habis' : `Stok ${product.stock} ${product.unit}`}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-2">
                          <div>
                            <p className="font-bold text-sm text-orbit-primary">
                              {formatRupiah(product.sellPrice)}
                            </p>
                            <p className="text-[11px] text-[var(--text-subtle)]">
                              /{product.unit}
                            </p>
                          </div>
                          {!isOut && (
                            <span className="w-8 h-8 rounded-lg bg-orbit-primary/10 text-orbit-primary flex items-center justify-center">
                              <Plus className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </div>

          {/* Active Cashier Order List (ONLY inputted items) */}
          <div className="rounded-2xl border border-orbit-border bg-orbit-surface overflow-hidden">
            <div className="px-4 py-3 border-b border-orbit-border bg-orbit-surface2/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ReceiptText className="w-4 h-4 text-orbit-primary" />
                <h2 className="font-bold text-sm">Daftar Belanja Kasir</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearCart()
                    resetPaymentFields()
                  }}
                  className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-orbit-surface2 text-[var(--text-subtle)] flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <p className="font-semibold text-sm">Kasir Siap Melayani</p>
                <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto leading-relaxed">
                  Ketik nama produk di kolom pencarian di atas untuk memasukkan barang ke daftar belanja.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-orbit-border">
                {cart.map((item, idx) => (
                  <div
                    key={item.productId}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-mono text-[var(--text-subtle)] mt-0.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm leading-snug break-words">
                            {item.productName}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {formatRupiah(item.sellPrice)} / {item.unit}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-5 sm:pl-0">
                      {/* Stepper */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          aria-label={`Kurangi ${item.productName}`}
                          className="w-9 h-9 rounded-xl border border-orbit-border bg-orbit-surface2 flex items-center justify-center active:scale-95"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="min-w-[32px] text-center font-bold text-sm tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          aria-label={`Tambah ${item.productName}`}
                          className="w-9 h-9 rounded-xl bg-orbit-primary text-white flex items-center justify-center active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Line subtotal & remove */}
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm tabular-nums min-w-[82px] text-right">
                          {formatRupiah(item.sellPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          aria-label={`Hapus ${item.productName}`}
                          className="w-8 h-8 rounded-lg text-red-500 hover:bg-red-500/10 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Desktop Always-Visible Payment Panel */}
        <div className="hidden lg:block lg:col-span-5 sticky top-4">
          <div className="rounded-2xl border border-orbit-border bg-orbit-surface p-5 space-y-4">
            <h2 className="font-bold text-base border-b border-orbit-border pb-3">
              Pembayaran
            </h2>
            {renderPaymentControls()}
          </div>
        </div>
      </div>

      {/* Mobile Checkout Bottom Sheet */}
      {isMobileCheckoutOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-checkout-title"
        >
          <div className="w-full bg-orbit-surface border-t border-orbit-border rounded-t-3xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-orbit-border flex items-center justify-between shrink-0">
              <div>
                <h2 id="mobile-checkout-title" className="font-bold text-base">
                  Pembayaran Kasir
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {cartItemCount} barang • Total {formatRupiah(grandTotal)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileCheckoutOpen(false)}
                aria-label="Tutup pembayaran"
                className="w-9 h-9 rounded-xl bg-orbit-surface2 flex items-center justify-center text-[var(--text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto pb-safe">{renderPaymentControls()}</div>
          </div>
        </div>
      )}
    </div>
  )
}
