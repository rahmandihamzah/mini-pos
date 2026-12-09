export type ProductCategory =
  | 'Obat & Pestisida'
  | 'Pupuk'
  | 'Benih'
  | 'Alat Pertanian'
  | 'Lainnya'

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Obat & Pestisida',
  'Pupuk',
  'Benih',
  'Alat Pertanian',
  'Lainnya',
]

export type ProductUnit =
  | 'Pcs'
  | 'Botol'
  | 'Bungkus'
  | 'Sak'
  | 'Kg'
  | 'Liter'
  | 'Pack'
  | 'Kaleng'

export const PRODUCT_UNITS: ProductUnit[] = [
  'Pcs',
  'Botol',
  'Bungkus',
  'Sak',
  'Kg',
  'Liter',
  'Pack',
  'Kaleng',
]

export interface Product {
  id: string
  name: string
  category: ProductCategory
  unit: ProductUnit
  costPrice: number
  sellPrice: number
  stock: number
  minStock: number
  updatedAt: string
}

export interface CartItem {
  productId: string
  productName: string
  unit: ProductUnit
  costPrice: number
  sellPrice: number
  quantity: number
}

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer'
export type DiscountType = 'nominal' | 'percent'

export interface Transaction {
  id: string
  createdAt: string
  items: CartItem[]
  subtotal: number
  discountType: DiscountType
  discountValue: number
  discountAmount: number
  total: number
  totalCost: number
  profit: number
  paymentMethod: PaymentMethod
  amountPaid: number
  changeAmount: number
  note?: string
}

export interface StoreSettings {
  storeName: string
  address: string
  phone: string
  receiptFooter: string
  gasApiUrl: string
  reportPinEnabled: boolean
  reportPin: string
}

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'

export interface SyncStatus {
  mode: 'local' | 'sheets'
  syncing: boolean
  lastSyncedAt: string | null
  error: string | null
}
