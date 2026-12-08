import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, Eye, Crown } from 'lucide-react-native';
import { Text } from '@/components/typography/Text';
import {
  PLAN_LIMITS,
  PlanTierId,
  AccessMode,
  getRequiredPlanForHerdSize,
} from '@/utils/subscriptionLimits';

interface SubscriptionBannerProps {
  herdCount: number;
  effectivePlanTier: PlanTierId;
  accessMode: AccessMode;
  graceDaysRemaining: number;
  isWorker?: boolean;
}

export function SubscriptionBanner({
  herdCount,
  effectivePlanTier,
  accessMode,
  graceDaysRemaining,
  isWorker = false,
}: SubscriptionBannerProps) {
  const insets = useSafeAreaInsets();
  if (accessMode === 'active') return null;

  const currentPlan = PLAN_LIMITS[effectivePlanTier];
  const requiredPlan = getRequiredPlanForHerdSize(herdCount);
  const isViewOnly = accessMode === 'view_only';

  return (
    <View
      style={[
        styles.banner,
        {
          paddingTop: Math.max(insets.top, 8) + 4,
          backgroundColor: isViewOnly ? '#FEF2F2' : '#FFFBEB',
          borderBottomColor: isViewOnly ? '#FECACA' : '#FDE68A',
        },
      ]}
    >
      <View style={styles.row}>
        {isViewOnly ? (
          <Eye size={16} color="#DC2626" style={{ marginTop: 2 }} />
        ) : (
          <AlertTriangle size={16} color="#D97706" style={{ marginTop: 2 }} />
        )}
        <Text
          variant="caption"
          style={[
            styles.text,
            { color: isViewOnly ? '#7F1D1D' : '#78350F' },
          ]}
        >
          {isViewOnly
            ? `View-Only Mode (${herdCount}/${currentPlan.maxAnimals} animals). Editing is disabled until you upgrade to ${requiredPlan.name}.`
            : `Limit reached (${herdCount}/${currentPlan.maxAnimals}). Adding animals is disabled. ${graceDaysRemaining}d left before View-Only mode.`}
        </Text>
        {!isWorker && (
          <TouchableOpacity
            onPress={() => router.push('/screens/subscription')}
            style={[
              styles.btn,
              { backgroundColor: isViewOnly ? '#DC2626' : '#D97706' },
            ]}
          >
            <Crown size={12} color="#FFFFFF" />
            <Text variant="caption" weight="bold" style={{ color: '#FFFFFF', marginLeft: 4 }}>
              Upgrade
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
