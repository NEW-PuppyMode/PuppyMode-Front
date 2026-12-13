import type { MeResult } from '@/services/auth';
import { delay, http, HttpResponse } from 'msw';

/**
 * 약관 동의 시나리오 두 가지. (mocks/handlers.ts 참고)
 *
 * - terms: 신규 가입자. 로그인 직후 → 약관 동의 화면 → 동의하면 유형 검사.
 * - terms_update: 모든 단계를 마친 기존 회원. 홈 위 재동의 팝업 → 업데이트 소식 3장 → 홈.
 *   홈 데이터(/main)는 기본 목(mocks/api/puppy.ts)을 쓴다.
 *
 * 동의는 진짜 서버로 보내지 않고 여기서 상태만 바꾼다. 실제 계정의 동의 상태는 바뀌지 않는다.
 * JS를 다시 불러오면(Metro에서 r) 처음 상태로 돌아간다.
 * 실패 처리를 보려면 FAIL_AGREEMENT를 true로 바꾼다. (400 TERMS4001)
 */

const FAIL_AGREEMENT = false;

let termsAgreed = false;

const meHandler = (progress: Omit<MeResult, 'termsAgreed'>, label: string) =>
  http.get('*/auth/me', () => {
    const result: MeResult = { ...progress, termsAgreed };
    console.log(`[MSW] /auth/me → ${label}, termsAgreed:`, termsAgreed);
    return HttpResponse.json({
      isSuccess: true,
      code: 'AUTH_ME200',
      message: '사용자 정보 조회 성공',
      result,
    });
  });

const agreementHandler = http.post('*/terms/agreement', async ({ request }) => {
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
});

export const termsHandlers = [
  meHandler(
    {
      tutorialShown: false,
      onboardingCompleted: false,
      isPuppyTestCompleted: false,
      isOnboarded: false,
      userId: '12345',
    },
    '신규 가입자',
  ),
  agreementHandler,
];

export const termsUpdateHandlers = [
  meHandler(
    {
      tutorialShown: true,
      onboardingCompleted: true,
      isPuppyTestCompleted: true,
      isOnboarded: true,
      userId: '12345',
    },
    '기존 회원',
  ),
  agreementHandler,
];
