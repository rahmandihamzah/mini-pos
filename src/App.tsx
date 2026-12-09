import { Routes, Route, Navigate } from 'react-router-dom'
import { PosProvider } from '@/context/PosContext'
import { PosLayout } from '@/components/pos/PosLayout'
import { CashierPage } from '@/pages/pos/CashierPage'
import { ProductsPage } from '@/pages/pos/ProductsPage'
import { HistoryPage } from '@/pages/pos/HistoryPage'
import { ReportsPage } from '@/pages/pos/ReportsPage'
import { SettingsPage } from '@/pages/pos/SettingsPage'

export default function App() {
  return (
    <PosProvider>
      <Routes>
        <Route element={<PosLayout />}>
          <Route path="/" element={<CashierPage />} />
          <Route path="/produk" element={<ProductsPage />} />
          <Route path="/riwayat" element={<HistoryPage />} />
          <Route path="/laporan" element={<ReportsPage />} />
          <Route path="/pengaturan" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </PosProvider>
  )
}
