import type { MeResult } from '@/services/auth';
import type { IPuppyInfo } from '@/types/models/puppy';
import { delay, http, HttpResponse } from 'msw';

/**
 * 튜토리얼 시나리오: 온보딩을 막 마친 사용자 → 앱 진입 시 튜토리얼 팝업 4장.
 *
 * 켜는 법: .env에 EXPO_PUBLIC_MOCK_SCENARIO=tutorial (mocks/handlers.ts 참고)
 *
 * 앱을 켤 때마다(Metro r 포함) 튜토리얼이 뜬다. 진입 마킹은 기억하지 않는다.
 * 진입 시 마킹 API를 부르는지는 Metro 로그의 [MSW] POST /onboarding/tutorial/start로 본다.
 * (중도 종료 후 재접속 시 스킵은 서버가 이 마킹을 기억해서 생기는 동작이다)
 *
 * 견종·레벨은 아래 상수로 바꾼다. (견종은 utils/dogMapper가 이름에 든 단어로 판별)
 */

const PUPPY_LEVEL_NAME = '비숑'; // 눈송이 비숑 / 푸들 / 시바 / 코기로 바꿔서 확인
const PUPPY_LEVEL = 1;
const PUPPY_NAME = '멍멍이';

export const tutorialHandlers = [
  http.get('*/auth/me', () => {
    const result: MeResult = {
      tutorialShown: false,
      onboardingCompleted: true,
      isPuppyTestCompleted: true,
      isOnboarded: true,
      userId: '12345',
    };
    console.log('[MSW] /auth/me → 튜토리얼 전 사용자');
    return HttpResponse.json({
      isSuccess: true,
      code: 'AUTH_ME200',
      message: '사용자 정보 조회 성공',
      result,
    });
  }),

  http.get('*/main', async () => {
    await delay(300);
    const result: IPuppyInfo = {
      puppyLevel: PUPPY_LEVEL,
      puppyLevelName: PUPPY_LEVEL_NAME,
      puppyLevelPercent: 0,
      puppyImageUrl: '',
      didRecordYesterday: false,
      didRecordToday: false,
      isPuppyName: true,
      isMyName: true,
      isGoal: true,
      currentPuppyName: PUPPY_NAME,
      currentMyName: '나',
      isOnboarded: true,
    };
    return HttpResponse.json({
      isSuccess: true,
      code: '200',
      message: 'success',
      result,
    });
  }),

  http.post('*/onboarding/tutorial/start', async () => {
    await delay(300);
    console.log('[MSW] POST /onboarding/tutorial/start');
    return HttpResponse.json({
      isSuccess: true,
      code: 'ONBOARDING200',
      message: 'success',
    });
  }),
];
