import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import AdminDashboard from '@/pages/AdminDashboard'
import BudgetSettings from '@/pages/BudgetSettings'
import AddTransaction from '@/pages/AddTransaction'
import BudgetManagement from '@/pages/BudgetManagement'
import ProtectedRoute from '@/components/auth/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/add-transaction" element={<AddTransaction />} />
          <Route path="/budget-management" element={<BudgetManagement />} />
          <Route path="/budget" element={<BudgetSettings />} />
          <Route path="/admin" element={<AdminDashboard />} />
          {/* Add more protected routes here */}
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
