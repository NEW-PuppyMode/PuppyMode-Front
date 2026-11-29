import type { MeResult } from '@/services/auth';
import type {
  DrinkHistoryDTO,
  IPuppyInfo,
  IsRecorded,
} from '@/types/models/puppy';
import { delay, http, HttpResponse } from 'msw';

/**
 * 레벨업 시나리오: 홈 상단 카드의 경험치 바 애니메이션과 레벨업·진화 연출을 본다.
 *
 * 켜는 법: .env에 EXPO_PUBLIC_MOCK_SCENARIO=levelUp (mocks/handlers.ts 참고)
 *
 * 레벨 9, 50%에서 시작하고 음주 기록 1번에 경험치 40%가 오른다.
 *   1) 어제 기록 → 50% → 90%  : 바가 부드럽게 차오름
 *   2) 오늘 기록 → 레벨 10, 30% : 바가 100%까지 찬 뒤 레벨이 바뀌고 새 퍼센트까지 다시 참
 *                                 + LEVEL UP 배지 + 강아지 진화(1단계 → 2단계)
 * 마셨는지 여부와 상관없이 같은 만큼 오른다. 기록은 진짜 서버로 보내지 않는다.
 * JS를 다시 불러오면(Metro에서 r) 처음 값으로 돌아간다.
 */

const EXP_PER_RECORD = 40;

let level = 9;
let percent = 50;
let yesterdayRecorded = false;
let todayRecorded = false;

/** 기기 시간 기준 'YYYY-MM-DD' (요청의 drinkDate와 비교용) */
const toDateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const ok = (result: unknown) =>
  HttpResponse.json({
    isSuccess: true,
    code: 'COMMON200',
    message: '성공입니다.',
    result,
  });

export const levelUpHandlers = [
  // 앱 진입: 온보딩·튜토리얼을 모두 마친 사용자 → 홈으로 간다.
  http.get('*/auth/me', () => {
    const result: MeResult = {
      tutorialShown: true,
      onboardingCompleted: true,
      isPuppyTestCompleted: true,
      isOnboarded: true,
      userId: '12345',
    };
    return HttpResponse.json({
      isSuccess: true,
      code: 'AUTH_ME200',
      message: '사용자 정보 조회 성공',
      result,
    });
  }),

  // 이름·목표가 모두 있는 상태라 하단에 '음주 기록 할래!' 버튼이 나온다.
  http.get('*/main', async () => {
    await delay(300);
    const result: IPuppyInfo = {
      puppyLevel: level,
      puppyLevelName: '눈송이 비숑',
      puppyLevelPercent: percent,
      puppyImageUrl: '',
      didRecordYesterday: yesterdayRecorded,
      didRecordToday: todayRecorded,
      isPuppyName: true,
      isMyName: true,
      isGoal: true,
      currentPuppyName: '멍뭉이',
      currentMyName: '주인님',
      isOnboarded: true,
    };
    console.log(`[MSW] /main → Lv.${level} ${percent}%`);
    return ok(result);
  }),

  // 어제·오늘 기록 버튼 활성화 여부
  http.get('*/drink-history/status', async () => {
    await delay(200);
    const result: IsRecorded = { yesterdayRecorded, todayRecorded };
    return ok(result);
  }),

  http.post('*/drink-history', async ({ request }) => {
    await delay(300);
    const body = (await request.json()) as DrinkHistoryDTO;

    if (body.drinkDate === toDateString(new Date())) todayRecorded = true;
    else yesterdayRecorded = true;

    percent += EXP_PER_RECORD;
    if (percent >= 100) {
      level += 1;
      percent -= 100;
    }
    console.log(
      `[MSW] POST /drink-history → ${body.drinkDate} · Lv.${level} ${percent}%`,
    );
    return ok({});
  }),
];
