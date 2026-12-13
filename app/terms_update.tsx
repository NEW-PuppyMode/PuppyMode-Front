import { HomeBackdrop } from '@/components/page/home/HomeBackdrop';
import {
  PolicyModal,
  type PolicyModalType,
} from '@/components/page/policy/PolicyModal';
import { TermsReconsentPopup } from '@/components/page/terms/TermsReconsentPopup';
import {
  UPDATE_NEWS_IMAGE_HEIGHT,
  UPDATE_NEWS_PAGES,
} from '@/components/page/terms/updateNewsPages';
import { TutorialPopup } from '@/components/page/tutorial/TutorialPopup';
import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import { usePuppyInfoQuery } from '@/hooks/queries/usePuppyInfoQuery';
import type { MeResult } from '@/services/auth';
import { termsAPI } from '@/services/terms';
import { hideSplash } from '@/utils/splash';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler } from 'react-native';

/**
 * 기존 회원 약관 재동의 (Figma: 수정 2 · 기존 회원 팝업 간소화 + 동의 후 업데이트 소식).
 *
 * 홈 화면 위에 딤을 깔고 재동의 팝업 → 업데이트 소식 3장 → 홈 순서로 간다.
 * 진입 판정은 utils/authRoute.ts가 /auth/me의 termsAgreed로 한다. 서버가 동의를
 * 기록하므로 동의 후에는 다시 뜨지 않는다. 업데이트 소식 도중 앱을 꺼도 이미 동의한
 * 상태라 다음 실행에는 홈으로 간다.
 */
export default function TermsUpdateScreen() {
  const { data: puppyInfo } = usePuppyInfoQuery();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<'consent' | 'news'>('consent');
  const [submitting, setSubmitting] = useState(false);
  const [policyModal, setPolicyModal] = useState<PolicyModalType | null>(null);
  const [page, setPage] = useState(0);

  // 배경 홈 화면이 그려질 데이터가 오면 스플래시를 내린다. (utils/splash.ts)
  useEffect(() => {
    if (puppyInfo) hideSplash();
  }, [puppyInfo]);

  // Android 뒤로가기
  // - 팝업: 닫을 수 없는 팝업이라 기본 동작(앱 종료)에 맡긴다. 다시 켜면 또 뜬다.
  // - 업데이트 소식: 2·3장은 이전 장으로, 1장은 기본 동작(앱 종료)에 맡긴다.
  //   이미 동의해서 팝업으로 돌아갈 수 없고, 다시 켜면 홈으로 간다. (튜토리얼과 같은 처리)
  useEffect(() => {
    if (step !== 'news') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (page === 0) return false;
        setPage(page - 1);
        return true;
      },
    );
    return () => subscription.remove();
  }, [step, page]);

  const handleAgree = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await termsAPI.agree();
      // '/'는 캐시된 /auth/me로 갈 곳을 정한다(staleTime: Infinity).
      // 이후 '/'를 다시 거쳐도 이 화면으로 돌아오지 않게 동의 결과를 캐시에 반영한다.
      queryClient.setQueryData<MeResult>(QUERY_KEYS.me, (prev) =>
        prev ? { ...prev, termsAgreed: true } : prev,
      );
      setStep('news');
    } catch (error) {
      console.error('약관 재동의 등록 실패:', error);
      Alert.alert(
        '약관 동의를 저장하지 못했어요',
        '잠시 후 다시 시도해주세요.',
      );
    } finally {
      setSubmitting(false);
    }
  }, [submitting, queryClient]);

  const handleFinish = useCallback(() => {
    router.replace('/home');
  }, []);

  // 배경 홈 화면을 그릴 값이 오기 전에는 그리지 않는다. (튜토리얼과 동일한 처리)
  if (!puppyInfo) return null;

  return (
    <HomeBackdrop puppyInfo={puppyInfo}>
      {step === 'consent' ? (
        <TermsReconsentPopup
          submitting={submitting}
          onAgree={handleAgree}
          onOpenPolicy={setPolicyModal}
        />
      ) : (
        <TutorialPopup
          pages={UPDATE_NEWS_PAGES}
          chipLabel='업데이트 소식'
          imageHeight={UPDATE_NEWS_IMAGE_HEIGHT}
          page={page}
          onPageChange={setPage}
          onFinish={handleFinish}
        />
      )}

      <PolicyModal type={policyModal} onClose={() => setPolicyModal(null)} />
    </HomeBackdrop>
  );
}
