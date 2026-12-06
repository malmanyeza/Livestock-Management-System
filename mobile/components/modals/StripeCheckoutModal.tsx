import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {
  X,
  ExternalLink,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from 'lucide-react-native';
import { Text } from '@/components/typography/Text';
import { Button } from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { supabase } from '@/utils/supabase';

interface StripeTierInfo {
  id: 'bronze' | 'gold' | 'platinum' | 'enterprise';
  shortName: string;
  fullName: string;
  tagline: string;
  dotColor: string;
  accentBg: string;
  animalLimitLabel: string;
  userLimit: string;
  monthlyPrice: number;
  annualPrice: number;
}

interface StripeCheckoutModalProps {
  visible: boolean;
  tier: StripeTierInfo;
  isAnnual: boolean;
  onClose: () => void;
  onSuccess: (planId: string) => void;
}

export function StripeCheckoutModal({
  visible,
  tier,
  isAnnual,
  onClose,
  onSuccess,
}: StripeCheckoutModalProps) {
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [step, setStep] = useState<'confirm' | 'returning' | 'paid'>('confirm');
  const [error, setError] = useState('');

  const amount = isAnnual ? tier.annualPrice : tier.monthlyPrice;
  const priceLabel =
    tier.monthlyPrice === 0
      ? '$0/mo'
      : isAnnual
        ? `$${tier.annualPrice}/yr`
        : `$${tier.monthlyPrice}/mo`;

  useEffect(() => {
    if (visible) {
      setStep('confirm');
      setError('');
      setLoading(false);
      setVerifying(false);
    }
  }, [visible]);

  const verifySubscriptionActive = async () => {
    if (!supabase) return false;
    setVerifying(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user?.id) return false;
      const { data: prof } = await supabase
        .from('profiles')
        .select('subscription_tier, subscription_status')
        .eq('id', userData.user.id)
        .maybeSingle();

      if (prof?.subscription_tier === tier.id && prof?.subscription_status === 'active') {
        setStep('paid');
        onSuccess(tier.id);
        return true;
      }
      return false;
    } finally {
      setVerifying(false);
    }
  };

  const handleContinueToWeb = async () => {
    setError('');
    if (!supabase) {
      setError('Supabase is not connected.');
      return;
    }

    // Free plan (Bronze) — no payment required
    if (tier.id === 'bronze' || amount <= 0) {
      setLoading(true);
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user?.id) {
          await supabase
            .from('profiles')
            .update({
              subscription_tier: 'bronze',
              subscription_status: 'active',
              subscription_billing_cycle: isAnnual ? 'annual' : 'monthly',
            })
            .eq('id', userData.user.id);
        }
        setStep('paid');
        onSuccess('bronze');
      } catch (e: any) {
        setError(e.message || 'Failed to switch plan.');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('stripe-checkout', {
        body: {
          planId: tier.id,
          billingCycle: isAnnual ? 'annual' : 'monthly',
        },
      });
      if (fnErr) throw fnErr;
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error('No checkout URL returned by Stripe.');

      setStep('returning');
      await WebBrowser.openBrowserAsync(data.url);

      // User returned from web checkout — verify if webhook updated their plan
      await verifySubscriptionActive();
    } catch (e: any) {
      setError(e.message || 'Could not open Stripe Checkout.');
      setStep('confirm');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <X size={20} color={Colors.neutral[500]} />
          </TouchableOpacity>

          <View style={[styles.badgeIcon, { backgroundColor: tier.accentBg }]}>
            {step === 'paid' ? (
              <CheckCircle2 size={30} color={Colors.success[600]} />
            ) : (
              <Sparkles size={28} color={tier.dotColor} />
            )}
          </View>

          <Text variant="h5" weight="bold" color="neutral.900" style={styles.title}>
            {step === 'paid'
              ? `${tier.shortName} Plan Active!`
              : step === 'returning'
                ? 'Completing Your Upgrade'
                : `Upgrade to ${tier.shortName}`}
          </Text>

          <Text variant="caption" color="neutral.600" style={styles.subtitle}>
            {step === 'paid'
              ? `Your ${tier.fullName} is now active across mobile and web.`
              : step === 'returning'
                ? 'Finished paying on the web? Tap below to refresh your subscription.'
                : tier.tagline}
          </Text>

          <View style={styles.summaryBox}>
            <View style={styles.summaryItem}>
              <Text variant="caption" color="neutral.500">Price</Text>
              <Text variant="body" weight="bold" color="neutral.900">{priceLabel}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text variant="caption" color="neutral.500">Capacity</Text>
              <Text variant="body" weight="bold" color="neutral.900">{tier.animalLimitLabel}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text variant="caption" color="neutral.500">Billing</Text>
              <Text variant="body" weight="bold" color="neutral.900">
                {isAnnual ? 'Annual' : 'Monthly'}
              </Text>
            </View>
          </View>

          {amount > 0 && step === 'confirm' && (
            <View style={styles.infoBox}>
              <ShieldCheck size={16} color={Colors.primary[600]} />
              <Text variant="caption" color="neutral.600" style={{ flex: 1, marginLeft: 8 }}>
                You will be taken to our secure Stripe web checkout (Visa, Mastercard, Apple Pay, Google Pay). Your app unlocks automatically once paid.
              </Text>
            </View>
          )}

          {error ? (
            <View style={styles.errorBox}>
              <AlertCircle size={16} color={Colors.error[600]} />
              <Text variant="caption" color="error.600" style={{ flex: 1, marginLeft: 8 }}>
                {error}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            {step === 'confirm' && (
              <Button
                variant="primary"
                onPress={handleContinueToWeb}
                disabled={loading}
                style={{ backgroundColor: tier.dotColor }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <View style={styles.btnRow}>
                    {amount > 0 ? <CreditCard size={16} color="#FFFFFF" /> : null}
                    <Text variant="button" style={{ color: '#FFFFFF' }}>
                      {amount > 0 ? `Continue to Web Checkout (${priceLabel})` : `Switch to ${tier.shortName}`}
                    </Text>
                    {amount > 0 ? <ExternalLink size={14} color="#FFFFFF" /> : null}
                  </View>
                )}
              </Button>
            )}

            {step === 'returning' && (
              <Button
                variant="primary"
                onPress={verifySubscriptionActive}
                disabled={verifying}
                style={{ backgroundColor: Colors.primary[600] }}
              >
                {verifying ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text variant="button" style={{ color: '#FFFFFF' }}>
                    Refresh Subscription Status
                  </Text>
                )}
              </Button>
            )}

            <Button
              variant={step === 'paid' ? 'primary' : 'ghost'}
              onPress={onClose}
              style={{ marginTop: 8 }}
            >
              <Text
                variant="button"
                style={{ color: step === 'paid' ? '#FFFFFF' : Colors.neutral[600] }}
              >
                {step === 'paid' ? 'Done' : 'Cancel'}
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    padding: 4,
  },
  badgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    textAlign: 'center',
    marginTop: 12,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 4,
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.neutral[50],
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary[50],
    borderRadius: 10,
    padding: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.error[50],
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  actions: {
    marginTop: 18,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
