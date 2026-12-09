import { useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  PackagePlus,
  AlertTriangle,
  X,
} from 'lucide-react'
import { usePos } from '@/context/PosContext'
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  type Product,
  type ProductCategory,
  type ProductUnit,
} from '@/types/pos'
import { formatRupiah } from '@/utils/format'
import { cn } from '@/utils/cn'

interface ProductFormState {
  id?: string
  name: string
  category: ProductCategory
  unit: ProductUnit
  costPrice: string
  sellPrice: string
  stock: string
  minStock: string
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  category: 'Obat & Pestisida',
  unit: 'Botol',
  costPrice: '',
  sellPrice: '',
  stock: '0',
  minStock: '5',
}

export function ProductsPage() {
  const { products, upsertProduct, deleteProduct, restockProduct } = usePos()

  const [search, setSearch] = useState('')
  const [onlyLowStock, setOnlyLowStock] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  // Quick restock modal state
  const [restockTarget, setRestockTarget] = useState<Product | null>(null)
  const [restockQty, setRestockQty] = useState('10')

  const lowStockCount = useMemo(
    () => products.filter(p => p.stock <= p.minStock).length,
    [products]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter(p => {
      const matchLow = !onlyLowStock || p.stock <= p.minStock
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      return matchLow && matchQ
    })
  }, [products, search, onlyLowStock])

  const openAdd = () => {
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      category: p.category,
      unit: p.unit,
      costPrice: String(p.costPrice),
      sellPrice: String(p.sellPrice),
      stock: String(p.stock),
      minStock: String(p.minStock),
    })
    setFormOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await upsertProduct({
        id: form.id,
        name: form.name.trim(),
        category: form.category,
        unit: form.unit,
        costPrice: Math.max(0, Number(form.costPrice) || 0),
        sellPrice: Math.max(0, Number(form.sellPrice) || 0),
        stock: Math.max(0, Number(form.stock) || 0),
        minStock: Math.max(0, Number(form.minStock) || 0),
      })
      setFormOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmRestock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockTarget) return
    const qty = Number(restockQty) || 0
    if (qty === 0) return
    await restockProduct(restockTarget.id, qty)
    setRestockTarget(null)
  }

  const previewProfit = (Number(form.sellPrice) || 0) - (Number(form.costPrice) || 0)

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold">Produk & Stok</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {products.length} item terdaftar
            {lowStockCount > 0 && ` • ${lowStockCount} stok menipis`}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-11 px-4 rounded-xl bg-orbit-primary text-white font-semibold text-sm flex items-center gap-1.5 shadow-sm hover:bg-orbit-primary-light active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah
        </button>
      </div>

      {/* Search & Low Stock Toggle */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyLowStock(v => !v)}
          className={cn(
            'h-11 px-3.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-colors',
            onlyLowStock
              ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400'
              : 'border-orbit-border bg-orbit-surface text-[var(--text-muted)]'
          )}
        >
          <AlertTriangle className="w-4 h-4" />
          Stok Menipis ({lowStockCount})
        </button>
      </div>

      {/* Product Cards */}
      <div className="space-y-2.5">
        {filtered.map(product => {
          const margin = product.sellPrice - product.costPrice
          const isLow = product.stock <= product.minStock
          const isOut = product.stock <= 0

          return (
            <div
              key={product.id}
              className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-orbit-surface2 text-[var(--text-muted)]">
                    {product.category}
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-semibold px-2 py-0.5 rounded-md',
                      isOut
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : isLow
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    )}
                  >
                    Stok: {product.stock} {product.unit}
                  </span>
                </div>

                <h3 className="font-semibold text-sm sm:text-base leading-snug">
                  {product.name}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="text-[var(--text-muted)]">
                    Modal/HPP: <strong className="text-[var(--text-primary)]">{formatRupiah(product.costPrice)}</strong>
                  </span>
                  <span className="text-[var(--text-muted)]">
                    Jual: <strong className="text-orbit-primary">{formatRupiah(product.sellPrice)}</strong>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    Laba: {formatRupiah(margin)}/{product.unit}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-orbit-border">
                <button
                  type="button"
                  onClick={() => {
                    setRestockTarget(product)
                    setRestockQty('10')
                  }}
                  className="flex-1 sm:flex-initial h-9 px-3 rounded-xl bg-orbit-primary/10 text-orbit-primary font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-orbit-primary/15"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  Restok
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(product)}
                  aria-label={`Edit ${product.name}`}
                  className="h-9 px-3 rounded-xl border border-orbit-border bg-orbit-surface2 text-[var(--text-secondary)] text-xs font-medium flex items-center gap-1 hover:border-orbit-border2"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Hapus produk "${product.name}"?`)) {
                      void deleteProduct(product.id)
                    }
                  }}
                  aria-label={`Hapus ${product.name}`}
                  className="w-9 h-9 rounded-xl border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-500/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full sm:max-w-md bg-orbit-surface border-t sm:border border-orbit-border rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-orbit-border flex items-center justify-between">
              <h2 className="font-bold text-base">
                {form.id ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg bg-orbit-surface2 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Herbisida Roundup 1 Liter"
                  className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    onChange={e =>
                      setForm(f => ({ ...f, category: e.target.value as ProductCategory }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  >
                    {PRODUCT_CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Satuan
                  </label>
                  <select
                    value={form.unit}
                    onChange={e =>
                      setForm(f => ({ ...f, unit: e.target.value as ProductUnit }))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  >
                    {PRODUCT_UNITS.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Harga Modal / HPP (Rp)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    required
                    value={form.costPrice}
                    onChange={e => setForm(f => ({ ...f, costPrice: e.target.value }))}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    required
                    value={form.sellPrice}
                    onChange={e => setForm(f => ({ ...f, sellPrice: e.target.value }))}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-orbit-surface2 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Estimasi Laba per {form.unit}:</span>
                <span
                  className={cn(
                    'font-bold',
                    previewProfit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  )}
                >
                  {formatRupiah(previewProfit)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Stok Saat Ini
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    required
                    value={form.stock}
                    onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                    Batas Stok Menipis
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={form.minStock}
                    onChange={e => setForm(f => ({ ...f, minStock: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-orbit-border flex gap-2.5 pb-safe">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex-1 h-11 rounded-xl border border-orbit-border font-semibold text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-11 rounded-xl bg-orbit-primary text-white font-semibold text-sm shadow-sm hover:bg-orbit-primary-light disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Restock Modal */}
      {restockTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmRestock}
            className="w-full max-w-sm bg-orbit-surface border border-orbit-border rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-base">Tambah Stok (Restok)</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {restockTarget.name} (Stok sekarang: {restockTarget.stock} {restockTarget.unit})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="w-8 h-8 rounded-lg bg-orbit-surface2 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1.5">
                Jumlah Tambahan ({restockTarget.unit})
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={restockQty}
                onChange={e => setRestockQty(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-orbit-border bg-orbit-surface text-lg font-bold focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
              />
              <div className="flex gap-2 mt-2">
                {[5, 10, 20, 50].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRestockQty(String(n))}
                    className="flex-1 py-1.5 rounded-lg text-xs font-semibold border border-orbit-border bg-orbit-surface2 hover:border-orbit-primary"
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="flex-1 h-11 rounded-xl border border-orbit-border font-semibold text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-orbit-primary text-white font-semibold text-sm"
              >
                Simpan Stok
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
