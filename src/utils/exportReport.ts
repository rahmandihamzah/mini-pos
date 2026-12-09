import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import type { Product, StoreSettings, Transaction } from '@/types/pos'
import { formatDateShort, formatDateTime, formatRupiah } from './format'

export interface TopProductStat {
  productId: string
  productName: string
  unit: string
  qtySold: number
  revenue: number
  cost: number
  profit: number
}

export interface ReportSummary {
  transactionCount: number
  totalRevenue: number
  totalCost: number
  totalDiscount: number
  netProfit: number
  profitMarginPct: number
  byPaymentMethod: Record<'Tunai' | 'QRIS' | 'Transfer', { count: number; total: number }>
  topProducts: TopProductStat[]
}

export function computeReportSummary(transactions: Transaction[]): ReportSummary {
  let totalRevenue = 0
  let totalCost = 0
  let totalDiscount = 0
  let netProfit = 0

  const byPaymentMethod: ReportSummary['byPaymentMethod'] = {
    Tunai: { count: 0, total: 0 },
    QRIS: { count: 0, total: 0 },
    Transfer: { count: 0, total: 0 },
  }

  const productMap = new Map<string, TopProductStat>()

  for (const tx of transactions) {
    totalRevenue += tx.total
    totalCost += tx.totalCost
    totalDiscount += tx.discountAmount
    netProfit += tx.profit

    const pm = byPaymentMethod[tx.paymentMethod]
    if (pm) {
      pm.count += 1
      pm.total += tx.total
    }

    for (const item of tx.items) {
      const key = item.productId || item.productName
      const existing = productMap.get(key)
      const itemRev = item.sellPrice * item.quantity
      const itemCost = item.costPrice * item.quantity
      const itemProfit = itemRev - itemCost
      if (existing) {
        existing.qtySold += item.quantity
        existing.revenue += itemRev
        existing.cost += itemCost
        existing.profit += itemProfit
      } else {
        productMap.set(key, {
          productId: item.productId,
          productName: item.productName,
          unit: item.unit,
          qtySold: item.quantity,
          revenue: itemRev,
          cost: itemCost,
          profit: itemProfit,
        })
      }
    }
  }

  const topProducts = Array.from(productMap.values()).sort(
    (a, b) => b.qtySold - a.qtySold || b.revenue - a.revenue
  )

  const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0

  return {
    transactionCount: transactions.length,
    totalRevenue,
    totalCost,
    totalDiscount,
    netProfit,
    profitMarginPct,
    byPaymentMethod,
    topProducts,
  }
}

export function downloadReportPdf(params: {
  settings: StoreSettings
  periodLabel: string
  transactions: Transaction[]
  summary: ReportSummary
}) {
  const { settings, periodLabel, transactions, summary } = params
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()

  // Header
  doc.setFillColor(5, 150, 105)
  doc.rect(0, 0, pageWidth, 28, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(settings.storeName || 'IN TANI', 14, 12)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.text('Laporan Penjualan & Laba Bersih', 14, 18)
  doc.text(`Periode: ${periodLabel}`, 14, 23.5)

  doc.setFontSize(8.5)
  const printedAt = `Dicetak: ${formatDateTime(new Date().toISOString())}`
  doc.text(printedAt, pageWidth - 14, 23.5, { align: 'right' })

  // Summary Table
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Ringkasan Keuangan', 14, 37)

  autoTable(doc, {
    startY: 40,
    theme: 'grid',
    headStyles: { fillColor: [236, 243, 239], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { fontSize: 9.5, cellPadding: 3 },
    head: [['Total Transaksi', 'Total Omzet', 'Total Modal (HPP)', 'Laba Bersih', 'Margin']],
    body: [
      [
        `${summary.transactionCount} transaksi`,
        formatRupiah(summary.totalRevenue),
        formatRupiah(summary.totalCost),
        formatRupiah(summary.netProfit),
        `${summary.profitMarginPct.toFixed(1)}%`,
      ],
    ],
  })

  // Payment Methods Breakdown
  const afterSummaryY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Rekap Metode Pembayaran', 14, afterSummaryY)

  autoTable(doc, {
    startY: afterSummaryY + 3,
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105], textColor: 255 },
    styles: { fontSize: 9, cellPadding: 2.5 },
    head: [['Metode Pembayaran', 'Jumlah Transaksi', 'Total Nominal']],
    body: [
      ['Tunai', `${summary.byPaymentMethod.Tunai.count}`, formatRupiah(summary.byPaymentMethod.Tunai.total)],
      ['QRIS', `${summary.byPaymentMethod.QRIS.count}`, formatRupiah(summary.byPaymentMethod.QRIS.total)],
      ['Transfer', `${summary.byPaymentMethod.Transfer.count}`, formatRupiah(summary.byPaymentMethod.Transfer.total)],
    ],
  })

  // Top Selling Products
  const afterPaymentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Rekap Produk Terlaris', 14, afterPaymentY)

  autoTable(doc, {
    startY: afterPaymentY + 3,
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105], textColor: 255 },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    head: [['No', 'Nama Produk', 'Terjual', 'Omzet', 'Laba']],
    body:
      summary.topProducts.length > 0
        ? summary.topProducts.slice(0, 20).map((item, idx) => [
            String(idx + 1),
            item.productName,
            `${item.qtySold} ${item.unit}`,
            formatRupiah(item.revenue),
            formatRupiah(item.profit),
          ])
        : [['-', 'Belum ada produk terjual pada periode ini', '-', '-', '-']],
  })

  // Transaction List
  const afterTopY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Daftar Transaksi', 14, afterTopY)

  autoTable(doc, {
    startY: afterTopY + 3,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    head: [['No. Struk', 'Waktu', 'Metode', 'Item', 'Total', 'Laba']],
    body:
      transactions.length > 0
        ? transactions.map(tx => [
            tx.id,
            formatDateTime(tx.createdAt),
            tx.paymentMethod,
            tx.items.map(i => `${i.productName} (${i.quantity})`).join(', '),
            formatRupiah(tx.total),
            formatRupiah(tx.profit),
          ])
        : [['-', 'Tidak ada transaksi pada periode ini', '-', '-', '-', '-']],
    columnStyles: {
      3: { cellWidth: 58 },
    },
  })

  const safeSlug = periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const storeSlug = (settings.storeName || 'in-tani').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  doc.save(`laporan-${storeSlug}-${safeSlug || 'penjualan'}.pdf`)
}

export function downloadDatabaseXlsx(params: {
  settings: StoreSettings
  products: Product[]
  transactions: Transaction[]
  filenamePrefix?: string
}) {
  const { settings, products, transactions, filenamePrefix = 'database' } = params
  const wb = XLSX.utils.book_new()

  // Sheet 1: Produk
  const productRows = products.map(p => ({
    ID: p.id,
    Nama_Produk: p.name,
    Kategori: p.category,
    Satuan: p.unit,
    Harga_Modal_HPP: p.costPrice,
    Harga_Jual: p.sellPrice,
    Stok: p.stock,
    Min_Stok: p.minStock,
    Diperbarui: formatDateTime(p.updatedAt),
  }))
  const wsProducts = XLSX.utils.json_to_sheet(productRows)
  XLSX.utils.book_append_sheet(wb, wsProducts, 'Produk')

  // Sheet 2: Transaksi
  const txRows = transactions.map(tx => ({
    No_Struk: tx.id,
    Tanggal: formatDateTime(tx.createdAt),
    Metode_Bayar: tx.paymentMethod,
    Subtotal: tx.subtotal,
    Diskon: tx.discountAmount,
    Total_Bayar: tx.total,
    Total_Modal_HPP: tx.totalCost,
    Laba_Bersih: tx.profit,
    Uang_Diterima: tx.amountPaid,
    Kembalian: tx.changeAmount,
    Catatan: tx.note ?? '',
  }))
  const wsTx = XLSX.utils.json_to_sheet(txRows)
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi')

  // Sheet 3: Detail_Transaksi
  const detailRows: Record<string, string | number>[] = []
  for (const tx of transactions) {
    for (const item of tx.items) {
      detailRows.push({
        No_Struk: tx.id,
        Tanggal: formatDateShort(tx.createdAt),
        ID_Produk: item.productId,
        Nama_Produk: item.productName,
        Satuan: item.unit,
        Qty: item.quantity,
        Harga_Modal: item.costPrice,
        Harga_Jual: item.sellPrice,
        Subtotal: item.sellPrice * item.quantity,
        Laba_Item: (item.sellPrice - item.costPrice) * item.quantity,
      })
    }
  }
  const wsDetails = XLSX.utils.json_to_sheet(detailRows)
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Detail_Transaksi')

  const storeSlug = (settings.storeName || 'in-tani').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const dateStamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `${filenamePrefix}-${storeSlug}-${dateStamp}.xlsx`)
}
