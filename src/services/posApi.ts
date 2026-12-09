import type { Product, StoreSettings, Transaction } from '@/types/pos'
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_PRODUCTS,
  INITIAL_TRANSACTIONS,
} from '@/data/seedPos'

const STORAGE_KEYS = {
  PRODUCTS: 'intani_pos_products_v1',
  TRANSACTIONS: 'intani_pos_transactions_v1',
  SETTINGS: 'intani_pos_settings_v1',
} as const

export function loadLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS)
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS))
      return INITIAL_PRODUCTS
    }
    return JSON.parse(raw) as Product[]
  } catch {
    return INITIAL_PRODUCTS
  }
}

export function saveLocalProducts(products: Product[]): void {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products))
}

export function loadLocalTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS))
      return INITIAL_TRANSACTIONS
    }
    return JSON.parse(raw) as Transaction[]
  } catch {
    return INITIAL_TRANSACTIONS
  }
}

export function saveLocalTransactions(transactions: Transaction[]): void {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions))
}

export function loadLocalSettings(): StoreSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    const envGasUrl = (import.meta.env.VITE_GAS_API_URL as string | undefined) ?? ''
    if (!raw) {
      const initial = { ...DEFAULT_STORE_SETTINGS, gasApiUrl: envGasUrl }
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initial))
      return initial
    }
    const parsed = JSON.parse(raw) as Partial<StoreSettings>
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
      gasApiUrl: parsed.gasApiUrl || envGasUrl,
    }
  } catch {
    return DEFAULT_STORE_SETTINGS
  }
}

export function saveLocalSettings(settings: StoreSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

// ─── Google Apps Script Web App API ──────────────────────────────────────────

interface GasResponse<T = unknown> {
  ok: boolean
  data?: T
  error?: string
}

export interface BootstrapPayload {
  products: Product[]
  transactions: Transaction[]
  settings?: Partial<StoreSettings>
}

export async function fetchFromGas(apiUrl: string): Promise<BootstrapPayload> {
  const url = `${apiUrl}${apiUrl.includes('?') ? '&' : '?'}action=bootstrap&t=${Date.now()}`
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal terhubung ke Google Sheets`)
  }
  const json = (await res.json()) as GasResponse<BootstrapPayload>
  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Format respons Google Sheets tidak valid')
  }
  return json.data
}

export async function postToGas<T = unknown>(
  apiUrl: string,
  action: string,
  payload: unknown
): Promise<T | undefined> {
  // Using text/plain avoids CORS preflight OPTIONS requests on Google Apps Script Web Apps
  const res = await fetch(apiUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, payload }),
  })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal mengirim data ke Google Sheets`)
  }
  const json = (await res.json()) as GasResponse<T>
  if (!json.ok) {
    throw new Error(json.error || 'Google Sheets mengembalikan error')
  }
  return json.data
}
