import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  CartItem,
  DiscountType,
  PaymentMethod,
  Product,
  StoreSettings,
  SyncStatus,
  Transaction,
} from '@/types/pos'
import {
  fetchFromGas,
  loadLocalProducts,
  loadLocalSettings,
  loadLocalTransactions,
  postToGas,
  saveLocalProducts,
  saveLocalSettings,
  saveLocalTransactions,
} from '@/services/posApi'
import { generateProductId, generateTransactionId } from '@/utils/format'

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

interface CheckoutInput {
  discountType: DiscountType
  discountValue: number
  paymentMethod: PaymentMethod
  amountPaid: number
  note?: string
}

interface PosContextValue {
  products: Product[]
  transactions: Transaction[]
  settings: StoreSettings
  cart: CartItem[]
  syncStatus: SyncStatus
  toasts: ToastMessage[]
  activeReceipt: Transaction | null
  setActiveReceipt: (tx: Transaction | null) => void
  dismissToast: (id: string) => void
  showToast: (message: string, type?: ToastMessage['type']) => void

  // Cart actions
  addToCart: (product: Product) => void
  updateCartQty: (productId: string, qty: number) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
  cartSubtotal: number
  cartItemCount: number

  // Transaction actions
  checkout: (input: CheckoutInput) => Promise<Transaction | null>

  // Product actions
  upsertProduct: (product: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  restockProduct: (id: string, addQty: number) => Promise<void>
  importProducts: (newProducts: Product[]) => Promise<void>

  // Settings & Sync
  updateSettings: (next: StoreSettings) => Promise<void>
  syncWithSheets: (customUrl?: string) => Promise<boolean>
}

const PosContext = createContext<PosContextValue | null>(null)

export function PosProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => loadLocalProducts())
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadLocalTransactions())
  const [settings, setSettings] = useState<StoreSettings>(() => loadLocalSettings())
  const [cart, setCart] = useState<CartItem[]>([])
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => ({
    mode: loadLocalSettings().gasApiUrl ? 'sheets' : 'local',
    syncing: false,
    lastSyncedAt: null,
    error: null,
  }))

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts(prev => [...prev.slice(-2), { id, type, message }])
      window.setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, 3200)
    },
    []
  )

  const syncWithSheets = useCallback(
    async (customUrl?: string): Promise<boolean> => {
      const apiUrl = (customUrl ?? settings.gasApiUrl).trim()
      if (!apiUrl) {
        setSyncStatus({ mode: 'local', syncing: false, lastSyncedAt: null, error: null })
        return false
      }

      setSyncStatus(prev => ({ ...prev, mode: 'sheets', syncing: true, error: null }))
      try {
        const data = await fetchFromGas(apiUrl)
        if (Array.isArray(data.products)) {
          setProducts(data.products)
          saveLocalProducts(data.products)
        }
        if (Array.isArray(data.transactions)) {
          const sorted = [...data.transactions].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          setTransactions(sorted)
          saveLocalTransactions(sorted)
        }
        if (data.settings) {
          setSettings(prev => {
            const merged = { ...prev, ...data.settings, gasApiUrl: apiUrl }
            saveLocalSettings(merged)
            return merged
          })
        }
        setSyncStatus({
          mode: 'sheets',
          syncing: false,
          lastSyncedAt: new Date().toISOString(),
          error: null,
        })
        return true
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal sinkronisasi ke Google Sheets'
        setSyncStatus({
          mode: 'sheets',
          syncing: false,
          lastSyncedAt: null,
          error: message,
        })
        showToast(message, 'error')
        return false
      }
    },
    [settings.gasApiUrl, showToast]
  )

  // Initial sync if Google Sheets URL is configured
  useEffect(() => {
    if (settings.gasApiUrl.trim()) {
      void syncWithSheets(settings.gasApiUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ─── Cart Operations ────────────────────────────────────────────────────────
  const addToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        showToast(`Stok "${product.name}" habis!`, 'error')
        return
      }
      setCart(prev => {
        const existing = prev.find(i => i.productId === product.id)
        if (existing) {
          if (existing.quantity >= product.stock) {
            showToast(`Stok "${product.name}" hanya tersisa ${product.stock} ${product.unit}`, 'info')
            return prev
          }
          return prev.map(i =>
            i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
          )
        }
        return [
          ...prev,
          {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            costPrice: product.costPrice,
            sellPrice: product.sellPrice,
            quantity: 1,
          },
        ]
      })
    },
    [showToast]
  )

  const updateCartQty = useCallback(
    (productId: string, qty: number) => {
      if (qty <= 0) {
        setCart(prev => prev.filter(i => i.productId !== productId))
        return
      }
      const product = products.find(p => p.id === productId)
      if (product && qty > product.stock) {
        showToast(`Stok maksimal ${product.stock} ${product.unit}`, 'info')
        return
      }
      setCart(prev =>
        prev.map(i => (i.productId === productId ? { ...i, quantity: qty } : i))
      )
    },
    [products, showToast]
  )

  const removeFromCart = useCallback((productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId))
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0),
    [cart]
  )

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  )

  // ─── Checkout ───────────────────────────────────────────────────────────────
  const checkout = useCallback(
    async (input: CheckoutInput): Promise<Transaction | null> => {
      if (cart.length === 0) return null

      const subtotal = cart.reduce((sum, item) => sum + item.sellPrice * item.quantity, 0)
      const rawDiscount =
        input.discountType === 'percent'
          ? Math.round((subtotal * Math.min(100, Math.max(0, input.discountValue))) / 100)
          : Math.max(0, Math.round(input.discountValue))
      const discountAmount = Math.min(subtotal, rawDiscount)
      const total = Math.max(0, subtotal - discountAmount)
      const totalCost = cart.reduce((sum, item) => sum + item.costPrice * item.quantity, 0)
      const profit = total - totalCost
      const amountPaid = input.paymentMethod === 'Tunai' ? input.amountPaid : total
      const changeAmount = Math.max(0, amountPaid - total)

      if (input.paymentMethod === 'Tunai' && amountPaid < total) {
        showToast('Uang bayar kurang dari total belanja', 'error')
        return null
      }

      const tx: Transaction = {
        id: generateTransactionId(transactions.length),
        createdAt: new Date().toISOString(),
        items: cart.map(item => ({ ...item })),
        subtotal,
        discountType: input.discountType,
        discountValue: input.discountValue,
        discountAmount,
        total,
        totalCost,
        profit,
        paymentMethod: input.paymentMethod,
        amountPaid,
        changeAmount,
        note: input.note?.trim() || undefined,
      }

      // Optimistically update local products (deduct stock) & transactions
      const nextProducts = products.map(p => {
        const bought = cart.find(c => c.productId === p.id)
        if (!bought) return p
        return {
          ...p,
          stock: Math.max(0, p.stock - bought.quantity),
          updatedAt: tx.createdAt,
        }
      })
      const nextTransactions = [tx, ...transactions]

      setProducts(nextProducts)
      saveLocalProducts(nextProducts)
      setTransactions(nextTransactions)
      saveLocalTransactions(nextTransactions)
      setCart([])
      setActiveReceipt(tx)

      // Push to Google Sheets if configured
      const apiUrl = settings.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'createTransaction', tx)
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
          showToast('Transaksi tersimpan ke Google Sheets')
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Gagal simpan ke Sheets'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: message }))
          showToast(`Tersimpan lokal, tapi gagal sync: ${message}`, 'error')
        }
      } else {
        showToast('Transaksi berhasil disimpan!')
      }

      return tx
    },
    [cart, products, transactions, settings.gasApiUrl, showToast]
  )

  // ─── Product CRUD ───────────────────────────────────────────────────────────
  const upsertProduct = useCallback(
    async (input: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString()
      const isEdit = Boolean(input.id)
      const product: Product = {
        ...input,
        id: input.id || generateProductId(),
        updatedAt: now,
      }

      const nextProducts = isEdit
        ? products.map(p => (p.id === product.id ? product : p))
        : [product, ...products]

      setProducts(nextProducts)
      saveLocalProducts(nextProducts)

      const apiUrl = settings.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'upsertProduct', product)
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal sync produk'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: msg }))
          showToast(msg, 'error')
          return
        }
      }
      showToast(isEdit ? 'Produk diperbarui' : 'Produk ditambahkan')
    },
    [products, settings.gasApiUrl, showToast]
  )

  const deleteProduct = useCallback(
    async (id: string) => {
      const nextProducts = products.filter(p => p.id !== id)
      setProducts(nextProducts)
      saveLocalProducts(nextProducts)
      setCart(prev => prev.filter(i => i.productId !== id))

      const apiUrl = settings.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'deleteProduct', { id })
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal hapus di Sheets'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: msg }))
          showToast(msg, 'error')
          return
        }
      }
      showToast('Produk dihapus')
    },
    [products, settings.gasApiUrl, showToast]
  )

  const restockProduct = useCallback(
    async (id: string, addQty: number) => {
      if (addQty === 0) return
      const target = products.find(p => p.id === id)
      if (!target) return
      const updated: Product = {
        ...target,
        stock: Math.max(0, target.stock + addQty),
        updatedAt: new Date().toISOString(),
      }
      const nextProducts = products.map(p => (p.id === id ? updated : p))
      setProducts(nextProducts)
      saveLocalProducts(nextProducts)

      const apiUrl = settings.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'upsertProduct', updated)
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal update stok ke Sheets'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: msg }))
          showToast(msg, 'error')
          return
        }
      }
      showToast(`Stok "${target.name}" sekarang ${updated.stock} ${target.unit}`)
    },
    [products, settings.gasApiUrl, showToast]
  )

  const importProducts = useCallback(
    async (newProducts: Product[]) => {
      setProducts(newProducts)
      saveLocalProducts(newProducts)
      const apiUrl = settings.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'bulkUpsertProducts', { products: newProducts })
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal sync import ke Sheets'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: msg }))
          showToast(msg, 'error')
          return
        }
      }
      showToast(`${newProducts.length} produk berhasil diimpor`)
    },
    [settings.gasApiUrl, showToast]
  )

  // ─── Settings ───────────────────────────────────────────────────────────────
  const updateSettings = useCallback(
    async (next: StoreSettings) => {
      setSettings(next)
      saveLocalSettings(next)
      const apiUrl = next.gasApiUrl.trim()
      if (apiUrl) {
        setSyncStatus(prev => ({ ...prev, mode: 'sheets', syncing: true, error: null }))
        try {
          await postToGas(apiUrl, 'saveSettings', next)
          setSyncStatus({
            mode: 'sheets',
            syncing: false,
            lastSyncedAt: new Date().toISOString(),
            error: null,
          })
          showToast('Pengaturan tersimpan & tersinkron ke Google Sheets')
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Pengaturan tersimpan lokal (gagal sync Sheets)'
          setSyncStatus(prev => ({ ...prev, syncing: false, error: msg }))
          showToast(msg, 'error')
        }
      } else {
        setSyncStatus({ mode: 'local', syncing: false, lastSyncedAt: null, error: null })
        showToast('Pengaturan toko disimpan')
      }
    },
    [showToast]
  )

  const value = useMemo<PosContextValue>(
    () => ({
      products,
      transactions,
      settings,
      cart,
      syncStatus,
      toasts,
      activeReceipt,
      setActiveReceipt,
      dismissToast,
      showToast,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      cartSubtotal,
      cartItemCount,
      checkout,
      upsertProduct,
      deleteProduct,
      restockProduct,
      importProducts,
      updateSettings,
      syncWithSheets,
    }),
    [
      products,
      transactions,
      settings,
      cart,
      syncStatus,
      toasts,
      activeReceipt,
      dismissToast,
      showToast,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      cartSubtotal,
      cartItemCount,
      checkout,
      upsertProduct,
      deleteProduct,
      restockProduct,
      importProducts,
      updateSettings,
      syncWithSheets,
    ]
  )

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>
}

export function usePos(): PosContextValue {
  const ctx = useContext(PosContext)
  if (!ctx) {
    throw new Error('usePos must be used within a PosProvider')
  }
  return ctx
}
