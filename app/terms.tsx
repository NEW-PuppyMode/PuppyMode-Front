/* eslint-disable @typescript-eslint/no-require-imports */
import LeftArrowIcon from '@/assets/icons/ic_left_arrow.svg';
import { PrimaryButton } from '@/components/common/buttons/PrimaryButton';
import {
  PolicyModal,
  type PolicyModalType,
} from '@/components/page/policy/PolicyModal';
import CircleExpoVideo from '@/components/page/signin/CircleExpoVideo';
import { TermsCheckRow } from '@/components/page/terms/TermsCheckRow';
import { useAuth } from '@/contexts/AuthContext';
import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import type { MeResult } from '@/services/auth';
import { termsAPI } from '@/services/terms';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * 약관 동의 (Figma: 약관 01 · 동의 전 / 약관 02 · 전체 동의).
 *
 * 처음 시작하는 사람(신규 가입자, 온보딩을 마치지 않은 사람)이 로그인 직후 본다.
 * 진입 판정은 utils/authRoute.ts가 /auth/me의 termsAgreed로 한다.
 * 동의하면 POST /terms/agreement 후 '/'로 돌아가 다음 단계(유형 검사 등)로 이어진다.
 */
export default function TermsScreen() {
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  const [ageOver14, setAgeOver14] = useState(false);
  const [serviceTerms, setServiceTerms] = useState(false);
  const [policyModal, setPolicyModal] = useState<PolicyModalType | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const allChecked = ageOver14 && serviceTerms;

  const toggleAll = useCallback(() => {
    const next = !allChecked;
    setAgeOver14(next);
    setServiceTerms(next);
  }, [allChecked]);

  // 동의 전에는 가입을 끝낸 게 아니므로, 뒤로 가면 로그아웃하고 로그인 화면으로 보낸다.
  const handleBack = useCallback(async () => {
    try {
      await logout();
    } finally {
      router.replace('/signin');
    }
  }, [logout]);

  const handleSubmit = useCallback(async () => {
    if (!allChecked || submitting) return;
    setSubmitting(true);
    try {
      await termsAPI.agree();
      // '/'는 캐시된 /auth/me로 갈 곳을 정한다(staleTime: Infinity).
      // 다시 받기 전에 넘어가면 이 화면으로 되돌아오므로 동의 결과를 캐시에 바로 반영한다.
      queryClient.setQueryData<MeResult>(QUERY_KEYS.me, (prev) =>
        prev ? { ...prev, termsAgreed: true } : prev,
      );
      router.replace('/');
    } catch (error) {
      console.error('약관 동의 등록 실패:', error);
      Alert.alert(
        '약관 동의를 저장하지 못했어요',
        '잠시 후 다시 시도해주세요.',
      );
      setSubmitting(false);
    }
  }, [allChecked, submitting, queryClient]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          hitSlop={8}
          accessibilityRole='button'
          accessibilityLabel='뒤로 가기'
        >
          <LeftArrowIcon width={10} height={18} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.hero}>
          {/* 로그인 화면과 같은 강아지 영상 */}
          <CircleExpoVideo
            source={require('../assets/videos/signin.mp4')}
            size={80}
            scale={1.2}
          />
          <View style={styles.heroText}>
            <Text style={styles.title}>몇가지만 확인할게요</Text>
            <Text style={styles.subtitle}>
              멍멍멍멍멍을 이용하기 위해 필요한 항목들이에요!
            </Text>
          </View>
        </View>

        <View style={styles.checks}>
          <View style={styles.allRow}>
            <TermsCheckRow
              label='전체 동의하기'
              checked={allChecked}
              onToggle={toggleAll}
            />
          </View>
          <View style={styles.divider} />
          <TermsCheckRow
            required
            label='만 14세 이상입니다'
            checked={ageOver14}
            onToggle={() => setAgeOver14((v) => !v)}
          />
          <TermsCheckRow
            required
            label='서비스 이용약관'
            checked={serviceTerms}
            onToggle={() => setServiceTerms((v) => !v)}
            onPressView={() => setPolicyModal('terms')}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.notice}>
          가입하면 서비스 제공을 위해{' '}
          <Text
            style={styles.noticeLink}
            onPress={() => setPolicyModal('privacy')}
            accessibilityRole='link'
          >
            개인정보 처리방침
          </Text>
          에 따라{'\n'}개인정보가 처리돼요.
        </Text>
        <View style={styles.buttonWrap}>
          <PrimaryButton
            title='계속하기'
            onPress={handleSubmit}
            disabled={!allChecked || submitting}
          />
        </View>
      </View>

      <PolicyModal type={policyModal} onClose={() => setPolicyModal(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 60,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  // Figma 아이콘 칸(24x24) 가운데에 화살표(10x18)를 둔다.
  backButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    marginTop: 16,
    paddingHorizontal: 16,
    rowGap: 36,
  },
  hero: {
    alignItems: 'center',
    rowGap: 16,
  },
  heroText: {
    alignItems: 'center',
    rowGap: 4,
  },
  title: {
    fontSize: 24,
    lineHeight: 40,
    fontWeight: '700',
    color: '#282828',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#777777', // grayscale-600
    textAlign: 'center',
  },
  checks: {
    rowGap: 16,
  },
  allRow: {
    minHeight: 29,
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#EBEBEB', // grayscale-200
  },
  footer: {
    alignItems: 'center',
  },
  notice: {
    paddingHorizontal: 16,
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
    color: '#868686', // text-tertiary
    textAlign: 'center',
  },
  noticeLink: {
    color: '#555555', // text-secondary
    textDecorationLine: 'underline',
  },
  buttonWrap: {
    alignSelf: 'stretch',
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
});
