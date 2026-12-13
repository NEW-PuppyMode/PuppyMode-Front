import CloseIcon from '@/assets/icons/terms/ic_close.svg';
import {
  BOTTOM_FADE_HEIGHT,
  BottomFade,
} from '@/components/page/policy/BottomFade';
import { PolicyDocument } from '@/components/page/policy/PolicyDocument';
import { PRIVACY_POLICY } from '@/constants/policies/privacyPolicy';
import { TERMS_OF_SERVICE } from '@/constants/policies/termsOfService';
import { useRef } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * 약관 전문 모달 (Figma: M-ONB 약관 · 서비스 이용약관 / 개인정보 처리방침 전문).
 * 약관 동의 화면·재동의 팝업에서 '보기'로 연다. 닫으면 연 화면으로 돌아간다.
 *
 * 설정에서 여는 전문(app/policy/[type].tsx)은 뒤로가기 헤더를 쓰는 화면이고,
 * 이쪽은 동의 흐름을 벗어나지 않게 화면 위에 띄우는 모달이다.
 */

export type PolicyModalType = 'terms' | 'privacy';

const POLICIES = {
  terms: { title: '서비스 이용약관', markdown: TERMS_OF_SERVICE },
  privacy: { title: '개인정보 처리방침', markdown: PRIVACY_POLICY },
} as const;

interface Props {
  /** 띄울 문서. null이면 닫혀 있다. */
  type: PolicyModalType | null;
  onClose: () => void;
}

export function PolicyModal({ type, onClose }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  // 닫혀서 내려가는 동안에도 내용이 비지 않게 마지막으로 연 문서를 기억해 둔다.
  const lastTypeRef = useRef<PolicyModalType>('terms');
  if (type) lastTypeRef.current = type;
  const policy = POLICIES[type ?? lastTypeRef.current];

  return (
    <Modal
      visible={type !== null}
      animationType='slide'
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.screen, { paddingTop: top }]}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {policy.title}
          </Text>
          <TouchableOpacity
            style={styles.close}
            onPress={onClose}
            hitSlop={8}
            accessibilityRole='button'
            accessibilityLabel='닫기'
          >
            <CloseIcon width={24} height={24} />
          </TouchableOpacity>
        </View>

        {/* 마지막 문단이 페이드에 가리지 않게 끝에 페이드 높이만큼 여백을 둔다. */}
        <ScrollView
          contentContainerStyle={{
            paddingBottom: bottom + BOTTOM_FADE_HEIGHT / 2,
          }}
        >
          <PolicyDocument markdown={policy.markdown} />
        </ScrollView>

        <BottomFade />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    // 제목이 닫기 버튼과 겹치지 않게 양쪽을 같이 비운다.
    paddingHorizontal: 56,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
    color: '#282828',
  },
  close: {
    position: 'absolute',
    right: 16,
    top: 16,
  },
});
