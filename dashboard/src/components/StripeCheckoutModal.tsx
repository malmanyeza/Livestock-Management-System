import { useState, useEffect } from 'react'
import { X, CreditCard, CheckCircle2, AlertCircle, Sparkles, ShieldCheck, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'

interface StripeTierInfo {
  id: 'bronze' | 'gold' | 'platinum' | 'enterprise'
  shortName: string
  fullName: string
  tagline: string
  dotColor: string
  accentBg: string
  animalLimit: string
  userLimit: string
  monthlyPrice: number
  annualPrice: number
}

interface StripeCheckoutModalProps {
  open: boolean
  tier: StripeTierInfo
  isAnnual: boolean
  onClose: () => void
  onSuccess: () => void
}

export function StripeCheckoutModal({
  open,
  tier,
  isAnnual,
  onClose,
  onSuccess,
}: StripeCheckoutModalProps) {
  const [loading, setLoading] = useState(false)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState('')

  const amount = isAnnual ? tier.annualPrice : tier.monthlyPrice
  const priceLabel =
    tier.monthlyPrice === 0
      ? '$0/mo'
      : isAnnual
        ? `$${tier.annualPrice}/yr`
        : `$${tier.monthlyPrice}/mo`

  useEffect(() => {
    if (open) {
      setLoading(false)
      setPaid(false)
      setError('')
    }
  }, [open])

  if (!open) return null

  const handleCheckout = async () => {
    setError('')

    if (tier.id === 'bronze' || amount <= 0) {
      setLoading(true)
      try {
        const { data: userData } = await supabase.auth.getUser()
        if (userData?.user?.id) {
          await supabase
            .from('profiles')
            .update({
              subscription_tier: 'bronze',
              subscription_status: 'active',
              subscription_billing_cycle: isAnnual ? 'annual' : 'monthly',
            })
            .eq('id', userData.user.id)
        }
        setPaid(true)
        onSuccess()
      } catch (e: any) {
        setError(e.message || 'Failed to switch plan.')
      } finally {
        setLoading(false)
      }
      return
    }

    setLoading(true)
    try {
      const baseUrl = window.location.origin + window.location.pathname
      const { data, error: fnErr } = await supabase.functions.invoke('stripe-checkout', {
        body: {
          planId: tier.id,
          billingCycle: isAnnual ? 'annual' : 'monthly',
          successUrl: `${baseUrl}?payment=success&plan=${tier.id}`,
          cancelUrl: `${baseUrl}?payment=cancelled`,
        },
      })
      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)
      if (!data?.url) throw new Error('No Stripe Checkout URL returned.')

      window.location.href = data.url
    } catch (e: any) {
      setError(e.message || 'Could not start Stripe Checkout.')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500"
        >
          <X size={18} />
        </button>

        <div className="text-center space-y-1.5">
          <div
            className="w-14 h-14 rounded-full mx-auto flex items-center justify-center"
            style={{ backgroundColor: paid ? '#E6F9F1' : '#F0F9EB' }}
          >
            {paid ? (
              <CheckCircle2 size={28} className="text-emerald-600" />
            ) : (
              <Sparkles size={26} style={{ color: tier.dotColor }} />
            )}
          </div>
          <h3 className="text-xl font-bold text-neutral-900">
            {paid ? `${tier.shortName} Plan Active!` : `Upgrade to ${tier.shortName}`}
          </h3>
          <p className="text-xs text-neutral-500">
            {paid ? `Your ${tier.fullName} is now active.` : tier.tagline}
          </p>
        </div>

        <div className="bg-neutral-50 rounded-xl p-3.5 border border-neutral-200 grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <span className="text-neutral-500 block">Price</span>
            <span className="font-bold text-neutral-900 text-sm mt-0.5 block">{priceLabel}</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Capacity</span>
            <span className="font-bold text-neutral-900 text-sm mt-0.5 block">{tier.animalLimit}</span>
          </div>
          <div>
            <span className="text-neutral-500 block">Billing</span>
            <span className="font-bold text-neutral-900 text-sm mt-0.5 block">
              {isAnnual ? 'Annual' : 'Monthly'}
            </span>
          </div>
        </div>

        {amount > 0 && !paid && (
          <div className="flex items-start gap-2.5 text-xs text-neutral-600 bg-[#F0F9EB] border border-[#DCEFC5] rounded-xl p-3">
            <ShieldCheck size={16} className="text-[#639A34] shrink-0 mt-0.5" />
            <span>
              Secured by <strong>Stripe</strong>. Pay with Visa, Mastercard, Apple Pay, or Google Pay. Your plan activates immediately across web and mobile.
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2 pt-1">
          {!paid && (
            <button
              onClick={handleCheckout}
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2"
              style={{ backgroundColor: tier.dotColor }}
            >
              {amount > 0 && <CreditCard size={16} />}
              <span>
                {loading
                  ? 'Redirecting to Stripe...'
                  : amount > 0
                    ? `Pay ${priceLabel} with Stripe`
                    : `Switch to ${tier.shortName}`}
              </span>
              {amount > 0 && !loading && <ExternalLink size={14} />}
            </button>
          )}

          <button
            onClick={onClose}
            className={`w-full py-2 rounded-xl text-xs font-semibold ${
              paid
                ? 'bg-neutral-900 text-white hover:bg-neutral-800'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {paid ? 'Done' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  )
}
