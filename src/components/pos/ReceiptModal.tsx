import { Printer, X, CheckCircle2 } from 'lucide-react'
import { usePos } from '@/context/PosContext'
import { formatDateTime, formatRupiah } from '@/utils/format'

export function ReceiptModal() {
  const { activeReceipt, setActiveReceipt, settings } = usePos()

  if (!activeReceipt) return null

  const handlePrint = () => {
    window.print()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-sm bg-orbit-surface border border-orbit-border rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Modal Header (not printed) */}
        <div className="px-4 py-3.5 border-b border-orbit-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-orbit-primary" />
            <h2 id="receipt-modal-title" className="font-bold text-sm">
              Struk Transaksi (58mm)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveReceipt(null)}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-orbit-surface2 text-[var(--text-muted)]"
            aria-label="Tutup struk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt Paper Preview (printed as 58mm) */}
        <div className="p-4 bg-orbit-surface2 flex justify-center max-h-[65vh] overflow-y-auto">
          <div
            id="receipt-print-area"
            className="w-[230px] bg-white text-black font-mono text-[11px] leading-snug p-3.5 rounded-lg shadow-sm border border-slate-200"
          >
            {/* Store Header */}
            <div className="text-center pb-2 border-b border-dashed border-black">
              <div className="font-bold text-[14px] tracking-wide uppercase">
                {settings.storeName || 'IN TANI'}
              </div>
              {settings.address && (
                <div className="text-[10px] mt-0.5 whitespace-pre-line">{settings.address}</div>
              )}
              {settings.phone && (
                <div className="text-[10px]">WA: {settings.phone}</div>
              )}
            </div>

            {/* Transaction Meta */}
            <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
              <div className="flex justify-between">
                <span>No:</span>
                <span className="font-semibold">{activeReceipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Tgl:</span>
                <span>{formatDateTime(activeReceipt.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bayar:</span>
                <span className="font-semibold">{activeReceipt.paymentMethod}</span>
              </div>
            </div>

            {/* Line Items */}
            <div className="py-2 border-b border-dashed border-black space-y-1.5">
              {activeReceipt.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`}>
                  <div className="font-semibold break-words">{item.productName}</div>
                  <div className="flex justify-between text-[10px]">
                    <span>
                      {item.quantity} {item.unit} x {formatRupiah(item.sellPrice)}
                    </span>
                    <span className="font-semibold">
                      {formatRupiah(item.quantity * item.sellPrice)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="py-2 border-b border-dashed border-black space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatRupiah(activeReceipt.subtotal)}</span>
              </div>
              {activeReceipt.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>
                    Diskon
                    {activeReceipt.discountType === 'percent'
                      ? ` (${activeReceipt.discountValue}%)`
                      : ''}
                  </span>
                  <span>-{formatRupiah(activeReceipt.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-[12px] pt-1 border-t border-dotted border-black">
                <span>TOTAL</span>
                <span>{formatRupiah(activeReceipt.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bayar ({activeReceipt.paymentMethod})</span>
                <span>{formatRupiah(activeReceipt.amountPaid)}</span>
              </div>
              {activeReceipt.paymentMethod === 'Tunai' && (
                <div className="flex justify-between font-semibold">
                  <span>Kembalian</span>
                  <span>{formatRupiah(activeReceipt.changeAmount)}</span>
                </div>
              )}
            </div>

            {activeReceipt.note && (
              <div className="py-1.5 border-b border-dashed border-black text-[10px]">
                Catatan: {activeReceipt.note}
              </div>
            )}

            {/* Footer */}
            <div className="pt-2.5 text-center text-[10px] whitespace-pre-line">
              {settings.receiptFooter || 'Terima kasih telah berbelanja!'}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 flex gap-2.5 bg-orbit-surface border-t border-orbit-border">
          <button
            type="button"
            onClick={() => setActiveReceipt(null)}
            className="flex-1 h-11 rounded-xl border border-orbit-border font-semibold text-sm text-[var(--text-secondary)] hover:bg-orbit-surface2 active:scale-[0.98]"
          >
            Selesai
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 h-11 rounded-xl bg-orbit-primary text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-orbit-primary-light active:scale-[0.98]"
          >
            <Printer className="w-4 h-4" />
            Cetak 58mm
          </button>
        </div>
      </div>
    </div>
  )
}
