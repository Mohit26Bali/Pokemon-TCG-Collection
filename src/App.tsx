import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { PacksPage } from './pages/PacksPage'
import { OpenPackPage } from './pages/OpenPackPage'
import { CollectionPage } from './pages/CollectionPage'
import { BindersPage } from './pages/BindersPage'
import { BinderDetailPage } from './pages/BinderDetailPage'
import { StatsPage } from './pages/StatsPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="packs" element={<PacksPage />} />
        <Route path="open/:setId" element={<OpenPackPage />} />
        <Route path="collection" element={<CollectionPage />} />
        <Route path="binders" element={<BindersPage />} />
        <Route path="binders/:id" element={<BinderDetailPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<HomePage />} />
      </Route>
    </Routes>
  )
}
