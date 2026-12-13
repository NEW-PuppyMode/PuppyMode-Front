import TermsIcon from '@/assets/icons/terms/ic_terms.svg';
import type { PolicyModalType } from '@/components/page/policy/PolicyModal';
import { TermsCheckRow } from '@/components/page/terms/TermsCheckRow';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

/**
 * 기존 회원 약관 재동의 팝업 (Figma: 기존 회원 약관 재동의 팝업 · 동의 전 / 필수 체크 → 활성).
 *
 * 필수 두 개를 모두 체크해야 버튼이 켜진다. 닫기 버튼이 없고, 바깥을 눌러도 닫히지 않는다.
 * 팝업 자체만 그리고, 딤·배경은 화면(app/terms_update.tsx)이 깐다.
 */

// 카드 좌우 여백은 튜토리얼 팝업과 맞춘다. (Figma 393 폭 기준 카드 336)
const SCREEN_MARGIN_X = 20;

interface Props {
  /** 동의 요청 중이면 버튼을 막는다. */
  submitting: boolean;
  onAgree: () => void;
  onOpenPolicy: (type: PolicyModalType) => void;
}

export function TermsReconsentPopup({
  submitting,
  onAgree,
  onOpenPolicy,
}: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const [ageOver14, setAgeOver14] = useState(false);
  const [serviceTerms, setServiceTerms] = useState(false);

  const enabled = ageOver14 && serviceTerms && !submitting;

  return (
    <View style={[styles.card, { width: screenWidth - SCREEN_MARGIN_X * 2 }]}>
      <View style={styles.top}>
        <View style={styles.hero}>
          <TermsIcon width={44} height={44} />
          <View style={styles.heroText}>
            <Text style={styles.title}>약관이 새로워졌어요</Text>
            <Text style={styles.subtitle}>
              친구·응원 기능이 생기면서 약관이 바뀌었어요
            </Text>
          </View>
        </View>

        <View style={styles.checks}>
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
            onPressView={() => onOpenPolicy('terms')}
          />
        </View>
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity
          style={[styles.button, !enabled && styles.buttonDisabled]}
          onPress={onAgree}
          disabled={!enabled}
          activeOpacity={0.75}
        >
          <Text
            style={[styles.buttonText, !enabled && styles.buttonTextDisabled]}
          >
            동의하고 계속하기
          </Text>
        </TouchableOpacity>
        <Text style={styles.privacy} onPress={() => onOpenPolicy('privacy')}>
          <Text style={styles.privacyLink}>개인정보 처리방침</Text> 보기
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingTop: 25,
    paddingHorizontal: 15,
    paddingBottom: 15,
    rowGap: 24,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    // Figma drop-shadow 0 0 10 #0000000F
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  top: {
    rowGap: 16,
  },
  hero: {
    alignItems: 'center',
    rowGap: 16,
  },
  heroText: {
    alignItems: 'center',
    rowGap: 6,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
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
  divider: {
    height: 1,
    backgroundColor: '#EBEBEB', // grayscale-200
  },
  bottom: {
    alignItems: 'center',
    rowGap: 6,
  },
  button: {
    alignSelf: 'stretch',
    height: 48,
    borderRadius: 5,
    backgroundColor: '#0FD380',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#C1C1C1',
  },
  buttonText: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#F2FFF4', // green-050
  },
  buttonTextDisabled: {
    color: '#F1F1F1',
  },
  privacy: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#868686', // text-tertiary
    textAlign: 'center',
  },
  privacyLink: {
    textDecorationLine: 'underline',
  },
});
