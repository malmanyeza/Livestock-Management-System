import { useNavigate } from 'react-router-dom'
import { Crown, Lock, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { PLAN_LIMITS, getRequiredPlanForHerdSize } from '../utils/subscriptionLimits'

export function SubscriptionPaywall() {
  const navigate = useNavigate()
  const { profile, herdCount, effectivePlanTier } = useAuth()

  const currentPlan = PLAN_LIMITS[effectivePlanTier]
  const requiredPlan = getRequiredPlanForHerdSize(herdCount)
  const isWorker = profile?.role === 'worker'

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-neutral-50 min-h-[75vh]">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-neutral-200 shadow-lg p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Lock size={30} className="text-amber-600" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            <Crown size={13} />
            Subscription Upgrade Required
          </span>
          <h2 className="text-2xl font-extrabold text-neutral-900">
            Herd Limit Exceeded
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Your farm currently has <strong className="text-neutral-900">{herdCount} animals</strong>, which exceeds your{' '}
            <strong className="text-neutral-900">{currentPlan.name}</strong> limit of{' '}
            <strong className="text-neutral-900">{currentPlan.maxAnimals} animals</strong>.
          </p>
        </div>

        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 grid grid-cols-2 gap-3 text-left text-xs">
          <div>
            <span className="text-neutral-500 block">Current Plan</span>
            <span className="font-bold text-neutral-900 text-sm mt-0.5 block">{currentPlan.name}</span>
            <span className="text-neutral-500">Up to {currentPlan.maxAnimals} animals</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Required Plan</span>
            <span className="font-bold text-[#639A34] text-sm mt-0.5 block">{requiredPlan.name}</span>
            <span className="text-neutral-500">
              {Number.isFinite(requiredPlan.maxAnimals) ? `Up to ${requiredPlan.maxAnimals} animals` : 'Unlimited animals'}
            </span>
          </div>
        </div>

        {isWorker ? (
          <p className="text-xs text-neutral-500 bg-neutral-100 rounded-xl p-3">
            Please ask the farm owner to upgrade the Zvipfuwo subscription to restore access for this farm.
          </p>
        ) : (
          <button
            onClick={() => navigate('/subscription')}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white shadow-sm transition hover:opacity-95 flex items-center justify-center gap-2"
            style={{ backgroundColor: '#7AC142' }}
          >
            <Crown size={16} />
            <span>Upgrade to {requiredPlan.name}</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
