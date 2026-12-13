import type { IPuppyInfo } from '@/types/models/puppy';
import type {
  BlockedUser,
  CheerState,
  CheerTemplateList,
  ComplaintRequest,
  DrinkStatus,
  Friend,
  ReceivedCheer,
  ReceivedFriendRequest,
  SendCheerRequest,
  SocialSummary,
} from '@/types/models/social';
import { delay, http, HttpResponse } from 'msw';

/**
 * 소셜(친구·친구 요청·응원·차단·신고) 시나리오. 소셜 API 전체를 앱 안에서 가로챈다.
 * 수락·거절·응원·읽음·차단 등은 실제처럼 상태에 반영되고, JS를 다시 불러오면(Metro r)
 * 처음 상태로 돌아간다. 여기서 다루지 않는 요청은 진짜 서버로 간다.
 * 홈(/main)은 임시 이름(김유저 · 뭉뭉이, Lv.8 40%)으로 고정한다.
 *
 * 홈 빨간 점은 '받은 요청 또는 안 읽은 응원'이 있으면 뜬다. social은 안 읽은 응원이
 * 2건이라, 요청을 모두 처리해도 받은 응원 탭에 들어가기 전까지 점이 남는 게 정상이다.
 *
 * 켜는 법: .env에 EXPO_PUBLIC_MOCK_SCENARIO=<아래 이름> (mocks/handlers.ts 참고)
 *
 * - social: 모든 경우가 들어 있는 기본 데이터
 *   · 받은 요청 2건 (정우주, 이한솔)
 *   · 내 친구 7명 — 음주 문구 5종 × 응원 버튼 3종
 *       김인간      기록 없음                    → 문구 없음 · 버튼 없음
 *       나는나는김뭉뭉입니다  오늘 마심 (긴 이름)  → 오늘 한 잔 · 응원하기
 *       박쫑쫑      어제 마심, 이미 응원함        → 어제 한 잔 · 응원 보냄
 *       송이틀      어제·오늘 연속 마심           → 오늘 한 잔 · 응원하기 (보내면 한 번 더 응원하기)
 *       최짱짱      오늘 안 마심                  → 오늘은 안 마심 · 버튼 없음
 *       하어제      어제 마심, 오늘 안 마심        → 어제 한 잔 · 응원하기
 *       윤어제      어제 안 마심, 오늘 기록 없음   → 어제는 안 마심 · 버튼 없음
 *   · 받은 응원 4건 (오늘 사라짐 / 내일 사라짐, 안 읽음 2 · 읽음 2, 최짱짱에게 2건)
 *   · 차단 3명 (이차단, 김차단(이름 한 글자), 박차단(긴 이름))
 *   · 친구 코드 입력 (내 코드 4829)
 *       0000 → 존재하지 않는 코드 (FRIEND4041)    4829 → 내 코드 (FRIEND4001)
 *       1111 → 이미 친구 (FRIEND4091)             2222 → 이미 요청함 (FRIEND4092)
 *       3333 → 정우주가 보낸 요청 자동 수락         그 외 4~8자리 숫자 → 요청 보냄
 *       실패(0000·4829)를 5번 하면 이후 입력은 횟수 초과 (FRIEND4291)
 *   · 신고: 같은 사람을 같은 사유로 두 번 신고하면 COMPLAINT4091
 * - socialEmpty: 요청·친구·응원·차단 모두 없음 → 친구 목록·받은 응원·차단 관리 빈 화면
 * - socialRequestsOnly: 받은 요청만 있고 친구 0명 → '요청을 수락하면 친구가 돼요'
 * - socialNoCheers: 친구는 있지만 받은 응원 없음 → 받은 응원 빈 화면(친구 있음)
 */

// ── 날짜 ───────────────────────────────────────────────

/** 기기 시간 기준 'YYYY-MM-DD' */
const dateString = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** n시간 전 ISO 시각 */
const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

/** offsetDays일 뒤 자정(= 그날 밤 12시) ISO 시각 */
const midnightAfter = (offsetDays: number) => {
  const date = new Date();
  date.setHours(24, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
};

// ── 상태 모델 ──────────────────────────────────────────

type DayRecord = 'drank' | 'sober' | null; // null: 기록 없음

interface MockUser {
  userId: number;
  username: string;
  puppyName: string;
  puppyType: string;
  level: number;
  /** 친구 코드 */
  code: string;
}

interface MockFriend extends MockUser {
  yesterday: DayRecord;
  today: DayRecord;
  /** 내가 이미 응원을 보낸 날 */
  sentYesterday: boolean;
  sentToday: boolean;
}

interface SocialState {
  friends: MockFriend[];
  requests: (MockUser & { requestId: number; requestedAt: string })[];
  cheers: ReceivedCheer[];
  blocks: BlockedUser[];
  /** 내가 PENDING으로 보낸 요청의 상대 코드 */
  sentRequestCodes: string[];
  complaints: string[]; // `${userId}:${reason}`
  failedCodeCount: number;
  nextId: number;
}

const MY_CODE = '4829';
const MAX_CODE_FAILURES = 5;

// ── 서버 규칙 (API 문서 기준) ───────────────────────────

const toDrinkStatus = (f: MockFriend): DrinkStatus => {
  if (f.today === 'drank') return 'DRANK_TODAY';
  if (f.yesterday === 'drank') return 'DRANK_YESTERDAY';
  if (f.today === 'sober') return 'NOT_DRANK';
  if (f.yesterday === 'sober') return 'NOT_DRANK_YESTERDAY';
  return 'NONE';
};

const toCheer = (
  f: MockFriend,
): { state: CheerState; targetDate: string | null } => {
  const yesterdayOpen = f.yesterday === 'drank' && !f.sentYesterday;
  const todayOpen = f.today === 'drank' && !f.sentToday;
  // 어제가 남아 있으면 어제를 우선
  if (yesterdayOpen) return { state: 'ACTIVE', targetDate: dateString(-1) };
  if (todayOpen) return { state: 'ACTIVE', targetDate: dateString(0) };
  if (f.yesterday === 'drank' || f.today === 'drank') {
    return { state: 'SENT', targetDate: null };
  }
  return { state: 'DISABLED', targetDate: null };
};

const toFriend = (f: MockFriend): Friend => ({
  userId: f.userId,
  username: f.username,
  puppyName: f.puppyName,
  level: f.level,
  puppyType: f.puppyType,
  drinkStatus: toDrinkStatus(f),
  cheer: toCheer(f),
});

const toSummary = (s: SocialState): SocialSummary => {
  const pendingRequestCount = s.requests.length;
  const unreadCheerCount = s.cheers.filter((c) => !c.isRead).length;
  return {
    hasBadge: pendingRequestCount > 0 || unreadCheerCount > 0,
    pendingRequestCount,
    unreadCheerCount,
  };
};

// ── 기본 데이터 ────────────────────────────────────────

const USERS = {
  김인간: {
    userId: 41,
    username: '김인간',
    puppyName: '멍멍이',
    puppyType: 'SHIBA',
    level: 5,
    code: '41041',
  },
  김뭉뭉: {
    userId: 12,
    username: '나는나는김뭉뭉입니다',
    puppyName: '쿠키',
    puppyType: 'BICHON',
    level: 5,
    code: '1111',
  },
  박쫑쫑: {
    userId: 31,
    username: '박쫑쫑',
    puppyName: '두부',
    puppyType: 'POODLE',
    level: 4,
    code: '31031',
  },
  송이틀: {
    userId: 52,
    username: '송이름',
    puppyName: '콩이',
    puppyType: 'WELSH_CORGI',
    level: 12,
    code: '52052',
  },
  최짱짱: {
    userId: 40,
    username: '최짱짱',
    puppyName: '몽글이',
    puppyType: 'SHIBA',
    level: 5,
    code: '40040',
  },
  윤어제: {
    userId: 64,
    username: '윤어제',
    puppyName: '찹쌀이',
    puppyType: 'BICHON',
    level: 9,
    code: '64064',
  },
  하어제: {
    userId: 63,
    username: '이재이재이재이재이재',
    puppyName: '보리보리보리보리보리',
    puppyType: 'POODLE',
    level: 22,
    code: '63063',
  },
  정우주: {
    userId: 71,
    username: '정우주',
    puppyName: '별이',
    puppyType: 'BICHON',
    level: 5,
    code: '3333',
  },
  이한솔: {
    userId: 72,
    username: '이한솔',
    puppyName: '멍멍멍멍멍멍멍멍멍멍',
    puppyType: 'WELSH_CORGI',
    level: 1,
    code: '72072',
  },
  김차단: {
    userId: 81,
    username: '승',
    puppyName: '구름이',
    puppyType: 'BICHON',
    level: 3,
    code: '81081',
  },
  박차단: {
    userId: 82,
    username: '박차단차단차단차단차',
    puppyName: '보리',
    puppyType: 'SHIBA',
    level: 7,
    code: '82082',
  },
  이차단: {
    userId: 83,
    username: '이차단',
    puppyName: '초코',
    puppyType: 'POODLE',
    level: 2,
    code: '83083',
  },
} satisfies Record<string, MockUser>;

const friend = (
  user: MockUser,
  yesterday: DayRecord,
  today: DayRecord,
  sent: { yesterday?: boolean; today?: boolean } = {},
): MockFriend => ({
  ...user,
  yesterday,
  today,
  sentYesterday: sent.yesterday ?? false,
  sentToday: sent.today ?? false,
});

const cheer = (
  cheerId: number,
  sender: MockUser,
  category: string,
  message: string,
  receivedHoursAgo: number,
  expiresIn: 'TODAY' | 'TOMORROW',
  isRead: boolean,
): ReceivedCheer => ({
  cheerId,
  sender: {
    userId: sender.userId,
    username: sender.username,
    puppyType: sender.puppyType,
  },
  category,
  message,
  receivedAt: hoursAgo(receivedHoursAgo),
  expiresAt: midnightAfter(expiresIn === 'TODAY' ? 0 : 1),
  expiresIn,
  isRead,
});

const DEFAULT_FRIENDS = () => [
  friend(USERS.김인간, null, null),
  friend(USERS.김뭉뭉, null, 'drank'),
  friend(USERS.박쫑쫑, 'drank', null, { yesterday: true }),
  friend(USERS.송이틀, 'drank', 'drank'),
  friend(USERS.최짱짱, null, 'sober'),
  friend(USERS.하어제, 'drank', 'sober'),
  friend(USERS.윤어제, 'sober', null),
];

const DEFAULT_REQUESTS = () => [
  { ...USERS.정우주, requestId: 101, requestedAt: hoursAgo(1) },
  { ...USERS.이한솔, requestId: 102, requestedAt: hoursAgo(5) },
];

// 서버 순서대로 최신순(오늘 도착 → 어제 도착). 친구 한 명은 하루에 한 번만 보낼 수 있어서
// 하루에 친구 수(6명)만큼만 넣었다. 읽음은 아래(오래된 것)부터 되므로 안 읽음은 맨 위에만 둔다.
const DEFAULT_CHEERS = () => [
  // 오늘 도착 (내일 밤 12시에 사라짐)
  cheer(
    201,
    USERS.박쫑쫑,
    'PRANK',
    '이정도면 알콜 중독이야',
    1,
    'TOMORROW',
    false,
  ),
  cheer(
    202,
    USERS.김뭉뭉,
    'CHEER',
    '마신 건 마신거고 다음이 중요해',
    2,
    'TOMORROW',
    false,
  ),
  cheer(203, USERS.송이틀, 'COMFORT', '너무 자책하지마', 3, 'TOMORROW', false),
  cheer(204, USERS.최짱짱, 'CHEER', '내일은 쉬어가자', 5, 'TOMORROW', true),
  cheer(
    205,
    USERS.하어제,
    'PRANK',
    '간이 남아나겠냐 진짜',
    7,
    'TOMORROW',
    true,
  ),
  cheer(206, USERS.김인간, 'COMFORT', '다 이유가 있겠지', 9, 'TOMORROW', true),
  // 어제 도착 (오늘 밤 12시에 사라짐)
  cheer(207, USERS.김뭉뭉, 'CHEER', '오늘도 수고했어', 18, 'TODAY', true),
  cheer(208, USERS.박쫑쫑, 'COMFORT', '그래 마실 수도 있지', 20, 'TODAY', true),
  cheer(209, USERS.송이틀, 'CHEER', '조금씩 줄여보자', 22, 'TODAY', true),
  cheer(
    210,
    USERS.최짱짱,
    'COMFORT',
    '마시고 풀렸으면 됐어',
    24,
    'TODAY',
    true,
  ),
  cheer(
    211,
    USERS.하어제,
    'PRANK',
    '너 이러다 진짜 큰일난다',
    26,
    'TODAY',
    true,
  ),
  cheer(212, USERS.김인간, 'CHEER', '응원할게, 화이팅!', 28, 'TODAY', true),
];

const blocked = (user: MockUser, blockedHoursAgo: number): BlockedUser => ({
  userId: user.userId,
  username: user.username,
  puppyName: user.puppyName,
  level: user.level,
  puppyType: user.puppyType,
  blockedAt: hoursAgo(blockedHoursAgo),
});

// 최근에 차단한 순서
const DEFAULT_BLOCKS = (): BlockedUser[] => [
  blocked(USERS.이차단, 3),
  blocked(USERS.김차단, 48),
  blocked(USERS.박차단, 120),
];

// 분류 값 중 'PRANK'만 문서로 확인됐다. 'COMFORT'·'CHEER'는 목에서만 쓰는 임시 값이다.
const CHEER_TEMPLATES: CheerTemplateList = {
  categories: [
    {
      category: 'PRANK',
      label: '장난',
      templates: [
        { id: 1, message: '이정도면 알콜 중독이야' },
        { id: 2, message: '매일 마시면 그거는 병이야' },
        { id: 3, message: '간이 남아나겠냐 진짜' },
        { id: 4, message: '병원 가서 검사 한번 받아봐' },
        { id: 5, message: '너 이러다 진짜 큰일난다' },
      ],
    },
    {
      category: 'COMFORT',
      label: '위로',
      templates: [
        { id: 11, message: '그래 마실 수도 있지' },
        { id: 12, message: '너무 자책하지마' },
        { id: 13, message: '다 이유가 있겠지' },
        { id: 14, message: '힘든 일 있었구나' },
        { id: 15, message: '마시고 풀렸으면 됐어' },
      ],
    },
    {
      category: 'CHEER',
      label: '응원',
      templates: [
        { id: 21, message: '마신 건 마신거고 다음이 중요해' },
        { id: 22, message: '내일은 쉬어가자' },
        { id: 23, message: '오늘도 수고했어' },
        { id: 24, message: '조금씩 줄여보자' },
        { id: 25, message: '응원할게, 화이팅!' },
      ],
    },
  ],
};

// ── 응답 헬퍼 ──────────────────────────────────────────

const ok = (result: unknown = {}, code = 'COMMON200') =>
  HttpResponse.json({ isSuccess: true, code, message: '성공입니다.', result });

const fail = (status: number, code: string, message: string) =>
  HttpResponse.json(
    { isSuccess: false, code, message, result: null },
    { status },
  );

// ── 핸들러 ─────────────────────────────────────────────

const createSocialHandlers = (initial: () => Partial<SocialState>) => {
  const state: SocialState = {
    friends: [],
    requests: [],
    cheers: [],
    blocks: [],
    sentRequestCodes: [],
    complaints: [],
    failedCodeCount: 0,
    nextId: 1000,
    ...initial(),
  };

  const findFriend = (userId: number) =>
    state.friends.find((f) => f.userId === userId);

  return [
    // 홈 데이터: 개발 중인 계정은 이름이 비어 있을 수 있어 임시 이름을 넣는다.
    // 레벨·경험치도 고정값이 되므로, 실제 계정 값을 보려면 시나리오를 끈다.
    http.get('*/main', async () => {
      await delay(300);
      const result: IPuppyInfo = {
        puppyLevel: 8,
        puppyLevelName: '눈송이 비숑',
        puppyLevelPercent: 40,
        puppyImageUrl: '',
        didRecordYesterday: false,
        didRecordToday: false,
        isPuppyName: true,
        isMyName: true,
        isGoal: true,
        currentPuppyName: '뭉뭉이',
        currentMyName: '김유저',
        isOnboarded: true,
      };
      return ok(result);
    }),

    http.get('*/social/summary', async () => {
      await delay(200);
      return ok(toSummary(state));
    }),

    // ── 친구 ──
    http.get('*/friends', async () => {
      await delay(300);
      const friends = [...state.friends]
        .sort((a, b) => a.username.localeCompare(b.username, 'ko'))
        .map(toFriend);
      return ok({ count: friends.length, friends }, 'FRIEND200');
    }),

    http.get('*/friends/code', async () => {
      await delay(200);
      return ok({ code: MY_CODE });
    }),

    http.get('*/friends/:userId/profile', async ({ params }) => {
      await delay(300);
      const f = findFriend(Number(params.userId));
      if (!f) return fail(404, 'FRIEND4042', '친구가 아니에요.');
      return ok({
        userId: f.userId,
        username: f.username,
        puppyName: f.puppyName,
        puppyType: f.puppyType,
        level: f.level,
      });
    }),

    http.delete('*/friends/:userId', async ({ params }) => {
      await delay(300);
      const userId = Number(params.userId);
      state.friends = state.friends.filter((f) => f.userId !== userId);
      state.cheers = state.cheers.filter((c) => c.sender.userId !== userId);
      return ok();
    }),

    // ── 친구 요청 ──
    http.post('*/friend-requests', async ({ request }) => {
      await delay(400);
      const { friendCode } = (await request.json()) as { friendCode: string };

      if (state.failedCodeCount >= MAX_CODE_FAILURES) {
        return fail(429, 'FRIEND4291', '코드 입력 횟수를 초과했어요.');
      }
      if (friendCode === MY_CODE) {
        state.failedCodeCount += 1;
        return fail(400, 'FRIEND4001', '내 코드예요.');
      }
      const target = Object.values(USERS).find((u) => u.code === friendCode);
      const isBlocked =
        !!target && state.blocks.some((b) => b.userId === target.userId);
      if (friendCode === '0000' || isBlocked) {
        state.failedCodeCount += 1;
        return fail(404, 'FRIEND4041', '존재하지 않는 코드예요.');
      }
      if (target && findFriend(target.userId)) {
        return fail(409, 'FRIEND4091', '이미 친구예요.');
      }
      if (
        friendCode === '2222' ||
        state.sentRequestCodes.includes(friendCode)
      ) {
        return fail(409, 'FRIEND4092', '이미 요청을 보냈어요.');
      }
      // 상대가 먼저 보낸 요청이 있으면 자동 수락
      const incoming = target
        ? state.requests.find((r) => r.userId === target.userId)
        : undefined;
      if (incoming) {
        state.requests = state.requests.filter((r) => r !== incoming);
        state.friends.push(friend(incoming, null, null));
        return ok({
          requestId: incoming.requestId,
          status: 'ACCEPTED',
          autoAccepted: true,
        });
      }
      state.sentRequestCodes.push(friendCode);
      return ok({
        requestId: (state.nextId += 1),
        status: 'PENDING',
        autoAccepted: false,
      });
    }),

    http.get('*/friend-requests/received', async () => {
      await delay(300);
      const requests: ReceivedFriendRequest[] = state.requests.map((r) => ({
        requestId: r.requestId,
        userId: r.userId,
        username: r.username,
        puppyName: r.puppyName,
        level: r.level,
        puppyType: r.puppyType,
        requestedAt: r.requestedAt,
      }));
      return ok({ count: requests.length, requests });
    }),

    http.post('*/friend-requests/:requestId/accept', async ({ params }) => {
      await delay(400);
      const requestId = Number(params.requestId);
      const req = state.requests.find((r) => r.requestId === requestId);
      if (!req) return fail(404, 'FRIEND4043', '요청을 찾을 수 없어요.');
      state.requests = state.requests.filter((r) => r !== req);
      state.friends.push(friend(req, null, null));
      return ok({ friendUserId: req.userId });
    }),

    http.post('*/friend-requests/:requestId/reject', async ({ params }) => {
      await delay(400);
      const requestId = Number(params.requestId);
      state.requests = state.requests.filter((r) => r.requestId !== requestId);
      return ok({});
    }),

    // ── 응원 ──
    http.get('*/cheer-templates', async () => {
      await delay(200);
      return ok(CHEER_TEMPLATES);
    }),

    http.post('*/friends/:userId/cheers', async ({ params, request }) => {
      await delay(400);
      const f = findFriend(Number(params.userId));
      const body = (await request.json()) as SendCheerRequest;
      if (!f) return fail(404, 'FRIEND4042', '친구가 아니에요.');
      if (body.targetDate === dateString(-1)) f.sentYesterday = true;
      else if (body.targetDate === dateString(0)) f.sentToday = true;
      console.log(
        `[MSW] 응원 보냄 → ${f.username} (${body.targetDate}, 문구 ${body.templateId})`,
      );
      return ok();
    }),

    http.get('*/cheers/received', async () => {
      await delay(300);
      return ok({ count: state.cheers.length, cheers: state.cheers });
    }),

    http.post('*/cheers/received/read', async () => {
      await delay(200);
      state.cheers = state.cheers.map((c) => ({ ...c, isRead: true }));
      return ok();
    }),

    // ── 차단 · 신고 ──
    http.get('*/blocks', async () => {
      await delay(300);
      return ok({ count: state.blocks.length, blocks: state.blocks });
    }),

    http.post('*/blocks', async ({ request }) => {
      await delay(400);
      const { userId } = (await request.json()) as { userId: number };
      if (state.blocks.some((b) => b.userId === userId)) {
        return fail(409, 'BLOCK4091', '이미 차단했어요.');
      }
      const f = findFriend(userId);
      if (!f) return fail(403, 'BLOCK4031', '친구가 아니에요.');
      state.friends = state.friends.filter((x) => x !== f);
      state.cheers = state.cheers.filter((c) => c.sender.userId !== userId);
      state.requests = state.requests.filter((r) => r.userId !== userId);
      state.blocks.unshift({
        userId: f.userId,
        username: f.username,
        puppyName: f.puppyName,
        level: f.level,
        puppyType: f.puppyType,
        blockedAt: new Date().toISOString(),
      });
      return ok();
    }),

    http.delete('*/blocks/:userId', async ({ params }) => {
      await delay(300);
      const userId = Number(params.userId);
      state.blocks = state.blocks.filter((b) => b.userId !== userId);
      return ok();
    }),

    http.post('*/complaints', async ({ request }) => {
      await delay(400);
      const body = (await request.json()) as ComplaintRequest;
      const key = `${body.userId}:${body.reason}`;
      if (state.complaints.includes(key)) {
        return fail(409, 'COMPLAINT4091', '이미 같은 사유로 신고했어요.');
      }
      state.complaints.push(key);
      console.log('[MSW] 신고 접수 →', body);
      return ok();
    }),
  ];
};

export const socialHandlers = createSocialHandlers(() => ({
  friends: DEFAULT_FRIENDS(),
  requests: DEFAULT_REQUESTS(),
  cheers: DEFAULT_CHEERS(),
  blocks: DEFAULT_BLOCKS(),
}));

export const socialEmptyHandlers = createSocialHandlers(() => ({}));

export const socialRequestsOnlyHandlers = createSocialHandlers(() => ({
  requests: DEFAULT_REQUESTS(),
}));

export const socialNoCheersHandlers = createSocialHandlers(() => ({
  friends: DEFAULT_FRIENDS(),
  requests: DEFAULT_REQUESTS(),
  blocks: DEFAULT_BLOCKS(),
}));
