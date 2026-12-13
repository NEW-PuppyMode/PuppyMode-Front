import { HomeBackdrop } from '@/components/page/home/HomeBackdrop';
import { TutorialImageOverlay } from '@/components/page/tutorial/TutorialImageOverlay';
import { TutorialPopup } from '@/components/page/tutorial/TutorialPopup';
import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import { usePuppyInfoQuery } from '@/hooks/queries/usePuppyInfoQuery';
import { onboardingAPI } from '@/services/onboarding';
import { logEvent } from '@/utils/analytics';
import { hideSplash } from '@/utils/splash';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

/**
 * 온보딩 직후 1회 노출되는 튜토리얼. 홈 화면 위에 딤을 깔고 팝업 4장을 넘겨 본다.
 * (기존 6단계 스포트라이트 튜토리얼은 af1cdeb 참고)
 *
 * 진입 시 POST /onboarding/tutorial/start로 "봤음"을 서버에 등록한다. 서버가 완료가
 * 아니라 진입 시점으로 정의한 API라, 중도에 앱을 종료해도 다시 노출되지 않는다.
 * 재노출 여부 판정은 app/index.tsx가 /auth/me의 tutorialShown으로 한다.
 */

export default function TutorialScreen() {
  const { data: puppyInfo } = usePuppyInfoQuery();
  const queryClient = useQueryClient();

  // 진입 마킹을 한 번만 보내기 위한 가드. 실패하면 false로 되돌려 종료 시 재시도한다.
  const tutorialMarkedRef = useRef(false);

  const [page, setPage] = useState(0);

  // 배경 홈 화면이 그려질 데이터가 오면 스플래시를 내린다. (utils/splash.ts)
  useEffect(() => {
    if (puppyInfo) hideSplash();
  }, [puppyInfo]);

  // ===== 진입 마킹 =====
  // 실패해도 튜토리얼은 그대로 진행시킨다. 안내를 못 보게 막을 이유가 없고,
  // 멱등한 API라 handleFinish에서 한 번 더 시도하면 된다.
  useEffect(() => {
    if (tutorialMarkedRef.current) return;
    tutorialMarkedRef.current = true;

    void onboardingAPI.startTutorial().catch((error) => {
      console.error('튜토리얼 진행 상태 등록 실패:', error);
      tutorialMarkedRef.current = false;
    });
  }, []);

  // Android 뒤로가기: 2~4페이지는 이전 페이지로, 1페이지는 기본 동작(앱 종료)에 맡긴다.
  // 튜토리얼은 진입 시 이미 '봤음'으로 등록돼서, 나갔다 다시 켜면 홈으로 간다.
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (page === 0) return false;
        setPage(page - 1);
        return true;
      },
    );
    return () => subscription.remove();
  }, [page]);

  // 페이지를 넘길 때 "직전 페이지를 통과했다"고 남긴다. 버튼·스와이프 둘 다 여기로 온다.
  // 마지막 페이지 통과는 tutorial_completed로 대신한다.
  const handlePageChange = useCallback((next: number) => {
    setPage((prev) => {
      if (next > prev) {
        logEvent('tutorial_step_completed', { step_number: prev + 1 });
      }
      return next;
    });
  }, []);

  const handleFinish = useCallback(async () => {
    logEvent('tutorial_completed');

    // 진입 시 마킹이 실패했다면 마지막으로 한 번 더 시도한다. 여기서도 실패하면
    // 다음 실행에 튜토리얼이 다시 뜨지만, 종료를 막지는 않는다.
    if (!tutorialMarkedRef.current) {
      try {
        await onboardingAPI.startTutorial();
        tutorialMarkedRef.current = true;
      } catch (error) {
        console.error('튜토리얼 진행 상태 등록 재시도 실패:', error);
      }
    }

    // 진입 판정의 근거가 되는 서버 상태를 새로 받게 한다. (app/index.tsx)
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.me });

    router.replace('/home');
  }, [queryClient]);

  // 배경 홈 화면을 그릴 값이 오기 전에는 그리지 않는다. (홈과 동일한 처리)
  if (!puppyInfo) return null;

  const level = puppyInfo.puppyLevel ?? 0;
  const breedName = puppyInfo.puppyLevelName ?? ''; // 강아지 종 ex)눈송이 비숑
  const puppyName = puppyInfo.currentPuppyName ?? ''; // 강아지 이름

  return (
    <HomeBackdrop puppyInfo={puppyInfo}>
      <TutorialPopup
        page={page}
        onPageChange={handlePageChange}
        onFinish={handleFinish}
        renderImageOverlay={(overlayPage, isActive, scale) => (
          <TutorialImageOverlay
            page={overlayPage}
            isActive={isActive}
            scale={scale}
            breedName={breedName}
            level={level}
            puppyName={puppyName}
          />
        )}
      />
    </HomeBackdrop>
  );
}
