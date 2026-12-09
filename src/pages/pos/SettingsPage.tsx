import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  Store,
  Cloud,
  RefreshCw,
  FileSpreadsheet,
  Upload,
  Save,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { usePos } from '@/context/PosContext'
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  type Product,
  type ProductCategory,
  type ProductUnit,
  type StoreSettings,
} from '@/types/pos'
import { downloadDatabaseXlsx } from '@/utils/exportReport'
import { generateProductId } from '@/utils/format'
import { cn } from '@/utils/cn'

export function SettingsPage() {
  const {
    settings,
    products,
    transactions,
    syncStatus,
    updateSettings,
    syncWithSheets,
    importProducts,
    showToast,
  } = usePos()

  const [form, setForm] = useState<StoreSettings>(settings)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateSettings({
        ...form,
        storeName: form.storeName.trim() || 'IN TANI',
        gasApiUrl: form.gasApiUrl.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTestSync = async () => {
    const url = form.gasApiUrl.trim()
    if (!url) {
      showToast('Tempel URL Web App Google Apps Script terlebih dahulu', 'info')
      return
    }
    const ok = await syncWithSheets(url)
    if (ok) {
      showToast('Berhasil terhubung & sinkron dengan Google Sheets!')
    }
  }

  const handleImportXlsx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: 'array' })
      const sheetName = wb.SheetNames.includes('Produk') ? 'Produk' : wb.SheetNames[0]
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName])
      if (rows.length === 0) {
        showToast('File Excel kosong', 'error')
        return
      }
      const now = new Date().toISOString()
      const parsed: Product[] = rows
        .map(row => {
          const name = String(row.Nama_Produk ?? row.name ?? row.Nama ?? '').trim()
          if (!name) return null
          const rawCat = String(row.Kategori ?? row.category ?? 'Lainnya')
          const category = PRODUCT_CATEGORIES.includes(rawCat as ProductCategory)
            ? (rawCat as ProductCategory)
            : 'Lainnya'
          const rawUnit = String(row.Satuan ?? row.unit ?? 'Pcs')
          const unit = PRODUCT_UNITS.includes(rawUnit as ProductUnit)
            ? (rawUnit as ProductUnit)
            : 'Pcs'
          return {
            id: String(row.ID ?? row.id ?? '') || generateProductId(),
            name,
            category,
            unit,
            costPrice: Math.max(0, Number(row.Harga_Modal_HPP ?? row.costPrice ?? 0) || 0),
            sellPrice: Math.max(0, Number(row.Harga_Jual ?? row.sellPrice ?? 0) || 0),
            stock: Math.max(0, Number(row.Stok ?? row.stock ?? 0) || 0),
            minStock: Math.max(0, Number(row.Min_Stok ?? row.minStock ?? 5) || 5),
            updatedAt: now,
          }
        })
        .filter((p): p is Product => p !== null)

      if (parsed.length === 0) {
        showToast('Kolom Nama_Produk tidak ditemukan di file Excel', 'error')
        return
      }
      await importProducts(parsed)
    } catch {
      showToast('Gagal membaca file Excel (.xlsx)', 'error')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-lg sm:text-xl font-bold">Pengaturan Toko & Database</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Atur identitas struk 58mm, koneksi Google Sheets, dan backup Excel (.xlsx).
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Store Identity */}
        <section className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Store className="w-4 h-4 text-orbit-primary" />
            Identitas Toko (Tampil di Struk 58mm & Laporan PDF)
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Nama Toko
            </label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={e => setForm(f => ({ ...f, storeName: e.target.value }))}
              placeholder="IN TANI"
              className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Alamat Toko
            </label>
            <input
              type="text"
              value={form.address}
              onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
              placeholder="Jl. Raya Pertanian No. 12"
              className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Nomor WhatsApp / Telepon
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="0812-3456-7890"
              className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              Catatan Footer Struk
            </label>
            <textarea
              rows={2}
              value={form.receiptFooter}
              onChange={e => setForm(f => ({ ...f, receiptFooter: e.target.value }))}
              className="w-full p-3 rounded-xl border border-orbit-border bg-orbit-surface text-sm focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
            />
          </div>
        </section>

        {/* Google Sheets Multi-Device Sync */}
        <section className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Cloud className="w-4 h-4 text-orbit-primary" />
              Database Google Sheets (Multi-Device Online)
            </div>
            <span
              className={cn(
                'text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1',
                syncStatus.mode === 'sheets' && !syncStatus.error
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-orbit-surface2 text-[var(--text-muted)]'
              )}
            >
              {syncStatus.mode === 'sheets' && !syncStatus.error ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Terhubung
                </>
              ) : (
                'Mode Lokal'
              )}
            </span>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
              URL Web App Google Apps Script
            </label>
            <input
              type="url"
              value={form.gasApiUrl}
              onChange={e => setForm(f => ({ ...f, gasApiUrl: e.target.value }))}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full h-11 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orbit-primary/40"
            />
            <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed">
              Kosongkan jika masih uji coba lokal. Untuk multi-HP online, deploy file{' '}
              <code className="font-mono font-semibold">google-apps-script/Code.gs</code> di Google
              Sheets lalu tempel URL Web App di sini.
            </p>
          </div>

          {syncStatus.error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{syncStatus.error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleTestSync()}
            disabled={syncStatus.syncing || !form.gasApiUrl.trim()}
            className="h-10 px-4 rounded-xl border border-orbit-primary/40 bg-orbit-primary/10 text-orbit-primary font-semibold text-xs flex items-center gap-2 disabled:opacity-40"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', syncStatus.syncing && 'animate-spin')} />
            Tes & Tarik Data dari Google Sheets
          </button>
        </section>

        {/* Optional PIN for Reports */}
        <section className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-orbit-primary" />
              <div>
                <p className="font-bold text-sm">Kunci PIN Halaman Laporan (Opsional)</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Kasir tetap langsung buka tanpa login; hanya Laporan Laba/HPP yang minta PIN.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.reportPinEnabled}
              onChange={e => setForm(f => ({ ...f, reportPinEnabled: e.target.checked }))}
              className="w-5 h-5 accent-emerald-600"
            />
          </div>

          {form.reportPinEnabled && (
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)] block mb-1">
                PIN Owner (4–6 angka)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.reportPin}
                onChange={e => setForm(f => ({ ...f, reportPin: e.target.value }))}
                className="w-40 h-10 px-3.5 rounded-xl border border-orbit-border bg-orbit-surface text-sm font-bold tracking-widest"
              />
            </div>
          )}
        </section>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto h-12 px-6 rounded-xl bg-orbit-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-orbit-primary-light active:scale-[0.98] disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>

      {/* Excel (.xlsx) Backup & Import */}
      <section className="rounded-2xl border border-orbit-border bg-orbit-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Export & Import Excel (.xlsx)
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Unduh seluruh database Produk & Transaksi sebagai file Excel (.xlsx), atau impor daftar
          produk dari file Excel.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadDatabaseXlsx({ settings, products, transactions })
              showToast('Database Excel (.xlsx) berhasil diunduh!')
            }}
            className="h-10 px-4 rounded-xl bg-emerald-600 text-white font-semibold text-xs flex items-center gap-2 hover:bg-emerald-700"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Database (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 rounded-xl border border-orbit-border bg-orbit-surface2 text-[var(--text-primary)] font-semibold text-xs flex items-center gap-2 hover:border-orbit-border2"
          >
            <Upload className="w-4 h-4" />
            Impor Produk (.xlsx)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={e => void handleImportXlsx(e)}
            className="hidden"
          />
        </div>
      </section>
    </div>
  )
}
