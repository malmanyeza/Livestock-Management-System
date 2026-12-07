import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Crown, Lock, ArrowRight, User } from 'lucide-react-native';
import { Text } from '@/components/typography/Text';
import Colors from '@/constants/Colors';
import { PLAN_LIMITS, PlanTierId, getRequiredPlanForHerdSize } from '@/utils/subscriptionLimits';

interface SubscriptionPaywallProps {
  herdCount: number;
  effectivePlanTier: PlanTierId;
  isWorker?: boolean;
}

export function SubscriptionPaywall({
  herdCount,
  effectivePlanTier,
  isWorker = false,
}: SubscriptionPaywallProps) {
  const currentPlan = PLAN_LIMITS[effectivePlanTier];
  const requiredPlan = getRequiredPlanForHerdSize(herdCount);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Lock size={30} color="#D97706" />
        </View>

        <View style={styles.badge}>
          <Crown size={13} color="#92400E" />
          <Text variant="caption" weight="bold" style={{ color: '#92400E', marginLeft: 5 }}>
            Subscription Upgrade Required
          </Text>
        </View>

        <Text variant="h5" weight="bold" color="neutral.900" style={styles.title}>
          Herd Limit Exceeded
        </Text>

        <Text variant="body2" color="neutral.600" style={styles.message}>
          Your farm currently has <Text weight="bold" color="neutral.900">{herdCount} animals</Text>, which exceeds your{' '}
          <Text weight="bold" color="neutral.900">{currentPlan.name}</Text> limit of{' '}
          <Text weight="bold" color="neutral.900">{currentPlan.maxAnimals} animals</Text>.
        </Text>

        <View style={styles.compareBox}>
          <View style={styles.compareCol}>
            <Text variant="caption" color="neutral.500">Current Plan</Text>
            <Text variant="body2" weight="bold" color="neutral.900" style={{ marginTop: 2 }}>
              {currentPlan.name}
            </Text>
            <Text variant="caption" color="neutral.500">
              Max {currentPlan.maxAnimals} animals
            </Text>
          </View>
          <View style={styles.compareCol}>
            <Text variant="caption" color="neutral.500">Required Plan</Text>
            <Text variant="body2" weight="bold" style={{ color: Colors.primary[600], marginTop: 2 }}>
              {requiredPlan.name}
            </Text>
            <Text variant="caption" color="neutral.500">
              {Number.isFinite(requiredPlan.maxAnimals)
                ? `Up to ${requiredPlan.maxAnimals} animals`
                : 'Unlimited animals'}
            </Text>
          </View>
        </View>

        {isWorker ? (
          <View style={styles.workerNotice}>
            <Text variant="caption" color="neutral.600" style={{ textAlign: 'center' }}>
              Please ask the farm owner to upgrade the Zvipfuwo subscription to restore access.
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.upgradeBtn}
            onPress={() => router.push('/screens/subscription')}
            activeOpacity={0.85}
          >
            <Crown size={16} color="#FFFFFF" />
            <Text variant="button" style={{ color: '#FFFFFF', marginHorizontal: 8 }}>
              Upgrade to {requiredPlan.name}
            </Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => router.push('/(tabs)/profile')}
          activeOpacity={0.75}
        >
          <User size={14} color={Colors.neutral[600]} />
          <Text variant="caption" weight="bold" color="neutral.600" style={{ marginLeft: 6 }}>
            Go to Profile / Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.neutral[50],
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 999,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  compareBox: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: Colors.neutral[50],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
    padding: 12,
    gap: 12,
    marginBottom: 18,
  },
  compareCol: {
    flex: 1,
  },
  workerNotice: {
    width: '100%',
    backgroundColor: Colors.neutral[100],
    borderRadius: 10,
    padding: 12,
  },
  upgradeBtn: {
    width: '100%',
    backgroundColor: Colors.primary[500],
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
});
