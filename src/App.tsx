import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useNetworkStatus } from './hooks/useNetworkStatus'
import Home from './pages/Home'
import Register from './pages/Register'
import Edit from './pages/Edit'
import Settings from './pages/Settings'

function UpdatePrompt() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div className="fixed bottom-4 left-4 right-4 bg-green-700 text-white rounded-xl p-4 flex items-center justify-between z-50 max-w-lg mx-auto">
      <span className="text-sm">新しいバージョンがあります</span>
      <button
        className="bg-white text-green-700 rounded-lg px-3 py-1 text-sm font-medium"
        onClick={() => updateServiceWorker(true)}
      >
        更新
      </button>
    </div>
  )
}

function OfflineIndicator() {
  const status = useNetworkStatus()
  if (status === 'online') return null
  return (
    <div className="fixed top-0 left-0 right-0 bg-red-500 text-white text-center py-2 text-sm z-50">
      ネットワーク接続なし
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <OfflineIndicator />
      <UpdatePrompt />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/item/new" element={<Register />} />
        <Route path="/item/:id" element={<Edit />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </BrowserRouter>
  )
}
