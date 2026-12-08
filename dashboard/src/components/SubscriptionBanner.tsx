import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Eye, Crown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { PLAN_LIMITS, getRequiredPlanForHerdSize } from '../utils/subscriptionLimits'

export function SubscriptionBanner() {
  const navigate = useNavigate()
  const { profile, herdCount, effectivePlanTier, accessMode, graceDaysRemaining } = useAuth()

  if (profile?.role === 'admin' || accessMode === 'active') return null

  const currentPlan = PLAN_LIMITS[effectivePlanTier]
  const requiredPlan = getRequiredPlanForHerdSize(herdCount)
  const isViewOnly = accessMode === 'view_only'
  const isWorker = profile?.role === 'worker'

  return (
    <div
      className={`px-4 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${
        isViewOnly
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2.5">
        {isViewOnly ? (
          <Eye size={18} className="text-red-600 shrink-0 mt-0.5 sm:mt-0" />
        ) : (
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
        )}
        <div className="text-xs sm:text-sm leading-snug">
          {isViewOnly ? (
            <>
              <strong>View-Only Mode:</strong> Your farm ({herdCount} animals) exceeds the{' '}
              <strong>{currentPlan.name}</strong> limit ({currentPlan.maxAnimals} animals) and your grace period has ended.
              You can view your data, but adding, editing, and deleting are disabled until you upgrade to{' '}
              <strong>{requiredPlan.name}</strong>.
            </>
          ) : (
            <>
              <strong>Herd Limit Reached ({herdCount} / {currentPlan.maxAnimals} animals):</strong> You can no longer add new animals on{' '}
              <strong>{currentPlan.name}</strong>. Upgrade to <strong>{requiredPlan.name}</strong> within{' '}
              <strong>{graceDaysRemaining} {graceDaysRemaining === 1 ? 'day' : 'days'}</strong> before your account switches to View-Only mode.
            </>
          )}
        </div>
      </div>

      {!isWorker && (
        <button
          onClick={() => navigate('/subscription')}
          className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-xs transition hover:opacity-95 ${
            isViewOnly ? 'bg-red-600' : 'bg-amber-600'
          }`}
        >
          <Crown size={13} />
          <span>Upgrade Plan</span>
        </button>
      )}
    </div>
  )
}
