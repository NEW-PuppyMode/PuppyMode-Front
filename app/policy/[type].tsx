import NavHeader from '@/components/common/NavHeader';
import {
  BOTTOM_FADE_HEIGHT,
  BottomFade,
} from '@/components/page/policy/BottomFade';
import { PolicyDocument } from '@/components/page/policy/PolicyDocument';
import { PRIVACY_POLICY } from '@/constants/policies/privacyPolicy';
import { TERMS_OF_SERVICE } from '@/constants/policies/termsOfService';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

/** 설정에서 여는 약관 전문. /policy/terms, /policy/privacy */
const POLICIES = {
  terms: { title: '서비스 이용약관', markdown: TERMS_OF_SERVICE },
  privacy: { title: '개인정보 처리방침', markdown: PRIVACY_POLICY },
} as const;

export type PolicyType = keyof typeof POLICIES;

export default function PolicyScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const { bottom } = useSafeAreaInsets();
  // 모르는 값이 오면 이용약관을 보여준다.
  const policy = POLICIES[type as PolicyType] ?? POLICIES.terms;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <NavHeader title={policy.title} />
      {/* 하단 안전 영역은 비워두지 않으므로 끝에 그만큼 여백을 더한다.
          마지막 문단이 아래쪽 페이드에 가리지 않게 페이드 절반만큼 더 띄운다. */}
      <ScrollView
        contentContainerStyle={{
          paddingBottom: bottom + BOTTOM_FADE_HEIGHT / 2,
        }}
      >
        <PolicyDocument markdown={policy.markdown} />
      </ScrollView>
      <BottomFade />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
