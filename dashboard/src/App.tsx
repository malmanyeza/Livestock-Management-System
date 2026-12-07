import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Health from './pages/Health'
import Genetics from './pages/Genetics'
import Production from './pages/Production'
import Records from './pages/Records'
import Nutrition from './pages/Nutrition'
import Register from './pages/Register'
import Marketplace from './pages/Marketplace'
import LivestockPro from './pages/LivestockPro'
import Profile from './pages/Profile'
import Tasks from './pages/Tasks'
import Subscription from './pages/Subscription'

import Login from './pages/Login'
import Workers from './pages/Workers'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SubscriptionPaywall } from './components/SubscriptionPaywall'

function ProtectedRoutes() {
  const { session, loading, profile, isOverPlanLimit } = useAuth()
  if (loading) return (
    <div className="flex items-center justify-center h-screen" style={{ backgroundColor: '#F8F9FA' }}>
      <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#7AC142', borderTopColor: 'transparent' }} />
    </div>
  )
  if (!session) return <Navigate to="/login" replace />

  const gate = (element: JSX.Element) => (isOverPlanLimit ? <SubscriptionPaywall /> : element)

  return (
    <Layout>
      <Routes>
        <Route path="/" element={gate(<Dashboard />)} />
        <Route path="/health" element={gate(<Health />)} />
        <Route path="/genetics" element={gate(<Genetics />)} />
        <Route path="/production" element={gate(<Production />)} />
        <Route path="/records" element={gate(<Records />)} />
        <Route path="/nutrition" element={gate(<Nutrition />)} />
        <Route path="/register" element={gate(<Register />)} />
        <Route path="/tasks" element={gate(<Tasks />)} />
        <Route path="/subscription" element={<Subscription />} />
        
        <Route 
          path="/marketplace" 
          element={profile?.role === 'worker' ? <Navigate to="/" replace /> : gate(<Marketplace />)} 
        />
        <Route 
          path="/workers" 
          element={(profile?.role === 'farmer' || profile?.role === 'admin') ? gate(<Workers />) : <Navigate to="/" replace />} 
        />
        <Route path="/livestock-pro" element={gate(<LivestockPro />)} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<ProtectedRoutes />} />
      </Routes>
    </AuthProvider>
  )
}
