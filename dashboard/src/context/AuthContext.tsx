import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import {
  AccessMode,
  GRACE_PERIOD_DAYS,
  PlanTierId,
  getSubscriptionAccessState,
} from '../utils/subscriptionLimits'

export interface Profile {
  id: string
  email: string
  role: string
  full_name?: string
  owner_first_name?: string
  owner_last_name?: string
  farm_name?: string
  phone_number?: string
  phone?: string
  address?: string
  location?: string
  province?: string
  farmer_id?: string
  current_production_year?: number
  subscription_tier?: string
  subscription_status?: string
  subscription_billing_cycle?: string
  subscription_expires_at?: string
  over_limit_since?: string | null
}

interface AuthContextType {
  session: Session | null
  loading: boolean
  signOut: () => Promise<void>
  profile: Profile | null
  farmers: Profile[]
  selectedFarmer: Profile | null
  setSelectedFarmer: (farmer: Profile | null) => void
  targetUserId: string | undefined
  farmerModalOpen: boolean
  setFarmerModalOpen: (open: boolean) => void
  selectedProductionYear: number
  setSelectedProductionYear: (year: number) => void
  refreshProfile: () => Promise<void>
  herdCount: number
  effectivePlanTier: PlanTierId
  maxAnimalsAllowed: number
  isOverPlanLimit: boolean
  accessMode: AccessMode
  graceDaysRemaining: number
  isViewOnly: boolean
  refreshHerdCount: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  loading: true,
  signOut: async () => {},
  profile: null,
  farmers: [],
  selectedFarmer: null,
  setSelectedFarmer: () => {},
  targetUserId: undefined,
  farmerModalOpen: false,
  setFarmerModalOpen: () => {},
  selectedProductionYear: 2026,
  setSelectedProductionYear: () => {},
  refreshProfile: async () => {},
  herdCount: 0,
  effectivePlanTier: 'bronze',
  maxAnimalsAllowed: 10,
  isOverPlanLimit: false,
  accessMode: 'active',
  graceDaysRemaining: GRACE_PERIOD_DAYS,
  isViewOnly: false,
  refreshHerdCount: async () => {}
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [farmers, setFarmers] = useState<Profile[]>([])
  const [selectedFarmer, setSelectedFarmerState] = useState<Profile | null>(null)
  const [farmerModalOpen, setFarmerModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedProductionYear, setSelectedProductionYear] = useState<number>(2026)
  const [herdCount, setHerdCount] = useState<number>(0)
  const [ownerSubscriptionProfile, setOwnerSubscriptionProfile] = useState<Profile | null>(null)

  const setSelectedFarmer = (farmer: Profile | null) => {
    setSelectedFarmerState(farmer)
    if (typeof window !== 'undefined' && window.localStorage) {
      if (farmer) {
        localStorage.setItem('selectedFarmerId', farmer.id)
      } else {
        localStorage.removeItem('selectedFarmerId')
      }
    }
  }

  const refreshProfile = async () => {
    if (session?.user.id) {
      await loadProfileAndFarmers(session.user.id)
    }
  }

  const loadProfileAndFarmers = async (uid: string) => {
    try {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
      setProfile(prof)
      if (prof?.current_production_year) {
        setSelectedProductionYear(prof.current_production_year)
      }
      if (prof?.role === 'admin') {
        const { data: farmersList } = await supabase.from('profiles').select('*').eq('role', 'farmer').order('full_name')
        const list = farmersList || []
        setFarmers(list)
        if (list.length > 0) {
          setSelectedFarmerState((prev) => {
            // Keep current selected farmer if they are still in the loaded list
            if (prev && list.some(f => f.id === prev.id)) {
              return prev
            }
            // Fallback to localStorage choice if valid
            if (typeof window !== 'undefined' && window.localStorage) {
              const storedId = localStorage.getItem('selectedFarmerId')
              const matched = list.find(f => f.id === storedId)
              if (matched) {
                return matched
              }
            }
            // Otherwise, auto-select the first farmer as a default fallback
            const defaultFarmer = list[0]
            if (typeof window !== 'undefined' && window.localStorage && defaultFarmer) {
              localStorage.setItem('selectedFarmerId', defaultFarmer.id)
            }
            return defaultFarmer
          })
        }
      }
    } catch (e) {
      console.error("Error loading profile/farmers:", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) {
        loadProfileAndFarmers(data.session.user.id)
      } else {
        setLoading(false)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        loadProfileAndFarmers(session.user.id)
      } else {
        setProfile(null)
        setFarmers([])
        setSelectedFarmer(null)
        setLoading(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  const signOut = async () => { await supabase.auth.signOut() }

  const targetUserId = profile?.role === 'admin' ? (selectedFarmer?.id || session?.user.id) : (profile?.role === 'worker' ? profile?.farmer_id : session?.user.id)

  const refreshHerdCount = async () => {
    if (!targetUserId || profile?.role === 'admin') {
      setHerdCount(0)
      return
    }
    try {
      const { count } = await supabase
        .from('animals')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', targetUserId)
      setHerdCount(count || 0)

      if (profile?.role === 'worker' && profile.farmer_id) {
        const { data: ownerProf } = await supabase
          .from('profiles')
          .select('id, email, role, subscription_tier, subscription_status, subscription_billing_cycle, subscription_expires_at, over_limit_since')
          .eq('id', profile.farmer_id)
          .maybeSingle()
        setOwnerSubscriptionProfile(ownerProf as Profile | null)
      } else {
        setOwnerSubscriptionProfile(null)
      }
    } catch (e) {
      console.error('Error checking herd count:', e)
    }
  }

  useEffect(() => {
    refreshHerdCount()
  }, [targetUserId, profile?.role, profile?.subscription_tier])

  const subscriptionSourceProfile = profile?.role === 'worker' ? ownerSubscriptionProfile : profile
  const accessState = getSubscriptionAccessState(subscriptionSourceProfile, herdCount)
  const { effectivePlanTier, maxAnimalsAllowed, accessMode, graceDaysRemaining, isViewOnly } = accessState
  const isOverPlanLimit = accessMode !== 'active'

  return (
    <AuthContext.Provider value={{
      session,
      loading,
      signOut,
      profile,
      farmers,
      selectedFarmer,
      setSelectedFarmer,
      targetUserId,
      farmerModalOpen,
      setFarmerModalOpen,
      selectedProductionYear,
      setSelectedProductionYear,
      refreshProfile,
      herdCount,
      effectivePlanTier,
      maxAnimalsAllowed,
      isOverPlanLimit,
      accessMode,
      graceDaysRemaining,
      isViewOnly,
      refreshHerdCount
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
