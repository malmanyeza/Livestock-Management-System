export type PlanTierId = 'bronze' | 'gold' | 'platinum' | 'enterprise';

export interface PlanLimitConfig {
  id: PlanTierId;
  name: string;
  maxAnimals: number;
  maxWorkers: number;
}

export const PLAN_LIMITS: Record<PlanTierId, PlanLimitConfig> = {
  bronze: {
    id: 'bronze',
    name: 'Kumusha Bronze (Free)',
    maxAnimals: 10,
    maxWorkers: 0,
  },
  gold: {
    id: 'gold',
    name: 'Hurudza Gold',
    maxAnimals: 100,
    maxWorkers: 0,
  },
  platinum: {
    id: 'platinum',
    name: 'Divisi Platinum',
    maxAnimals: 500,
    maxWorkers: 4,
  },
  enterprise: {
    id: 'enterprise',
    name: 'Mambo Enterprise',
    maxAnimals: Number.POSITIVE_INFINITY,
    maxWorkers: Number.POSITIVE_INFINITY,
  },
};

export interface SubscriptionProfileLike {
  role?: string | null;
  subscription_tier?: string | null;
  subscription_status?: string | null;
  subscription_expires_at?: string | null;
}

export function getEffectivePlanTier(profile?: SubscriptionProfileLike | null): PlanTierId {
  if (!profile) return 'bronze';
  if (profile.role === 'admin') return 'enterprise';

  const rawTier = (profile.subscription_tier || 'bronze').toLowerCase() as PlanTierId;
  if (!(rawTier in PLAN_LIMITS) || rawTier === 'bronze') {
    return 'bronze';
  }

  const status = (profile.subscription_status || '').toLowerCase();
  if (status && status !== 'active') {
    return 'bronze';
  }

  if (profile.subscription_expires_at) {
    const exp = new Date(profile.subscription_expires_at).getTime();
    if (!Number.isNaN(exp) && exp < Date.now()) {
      return 'bronze';
    }
  }

  return rawTier;
}

export function getRequiredPlanForHerdSize(herdSize: number): PlanLimitConfig {
  if (herdSize <= 10) return PLAN_LIMITS.bronze;
  if (herdSize <= 100) return PLAN_LIMITS.gold;
  if (herdSize <= 500) return PLAN_LIMITS.platinum;
  return PLAN_LIMITS.enterprise;
}
