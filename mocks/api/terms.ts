import type { MeResult } from '@/services/auth';
import { delay, http, HttpResponse } from 'msw';

/**
 * 신규 가입자 약관 동의 시나리오: 로그인 직후 → 약관 동의 화면 → 동의하면 유형 검사.
 *
 * 켜는 법: .env에 EXPO_PUBLIC_MOCK_SCENARIO=terms (mocks/handlers.ts 참고)
 *
 * 동의는 진짜 서버로 보내지 않고 여기서 상태만 바꾼다. 실제 계정의 동의 상태는 바뀌지 않는다.
 * JS를 다시 불러오면(Metro에서 r) 처음 상태로 돌아간다.
 * 실패 처리를 보려면 FAIL_AGREEMENT를 true로 바꾼다. (400 TERMS4001)
 */

const FAIL_AGREEMENT = false;

let termsAgreed = false;

export const termsHandlers = [
  http.get('*/auth/me', () => {
    const result: MeResult = {
      termsAgreed,
      tutorialShown: false,
      onboardingCompleted: false,
      isPuppyTestCompleted: false,
      isOnboarded: false,
      userId: '12345',
    };
    console.log('[MSW] /auth/me → 신규 가입자, termsAgreed:', termsAgreed);
    return HttpResponse.json({
      isSuccess: true,
      code: 'AUTH_ME200',
      message: '사용자 정보 조회 성공',
      result,
    });
  }),

  http.post('*/terms/agreement', async ({ request }) => {
    await delay(300);
    const body = (await request.json()) as {
      ageOver14?: boolean;
      serviceTerms?: boolean;
    };
    console.log('[MSW] POST /terms/agreement', body);

    if (FAIL_AGREEMENT || !body.ageOver14 || !body.serviceTerms) {
      return HttpResponse.json(
        {
          isSuccess: false,
          code: 'TERMS4001',
          message: '필수 약관에 모두 동의해주세요',
        },
        { status: 400 },
      );
    }

    termsAgreed = true;
    return HttpResponse.json({
      isSuccess: true,
      code: 'TERMS200',
      message: '약관 동의 성공',
    });
  }),
];
