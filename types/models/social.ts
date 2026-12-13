// 소셜(친구·친구 요청·응원) API 응답 타입.
// 백엔드가 profileImageUrl 대신 puppyType을 내려주기로 한 것을 전제로 한다.

/**
 * 강아지 견종. 백엔드 enum 전체 목록이 아직 확정되지 않아 string으로 받는다.
 * 확인된 값은 'BICHON' 하나다. 이미지는 utils/dogMapper의 getProfileDogImage로 고른다.
 */
export type PuppyType = string;

export interface SocialSummary {
  hasBadge: boolean;
  pendingRequestCount: number;
  unreadCheerCount: number;
}

/**
 * 친구 옆에 표시하는 음주 문구 상태. 어제·오늘 중 어느 쪽을 보여줄지는 서버가 정한다.
 * NONE은 어제·오늘 모두 기록이 없을 때만 온다.
 */
export type DrinkStatus =
  | 'DRANK_TODAY'
  | 'DRANK_YESTERDAY'
  | 'NOT_DRANK'
  | 'NOT_DRANK_YESTERDAY'
  | 'NONE';

/** 응원하기 버튼 상태 */
export type CheerState = 'ACTIVE' | 'SENT' | 'DISABLED';

export interface Friend {
  userId: number;
  username: string;
  puppyName: string;
  level: number;
  puppyType: PuppyType;
  drinkStatus: DrinkStatus;
  cheer: {
    state: CheerState;
    /** ACTIVE일 때만 값이 있다 ('YYYY-MM-DD') */
    targetDate: string | null;
  };
}

export interface FriendList {
  count: number;
  friends: Friend[];
}

export interface ReceivedFriendRequest {
  requestId: number;
  userId: number;
  username: string;
  puppyName: string;
  level: number;
  puppyType: PuppyType;
  requestedAt: string;
}

export interface ReceivedFriendRequestList {
  count: number;
  requests: ReceivedFriendRequest[];
}

export interface AcceptFriendRequestResult {
  friendUserId: number;
}

/** 응원 분류. 'PRANK' 외의 값 이름은 아직 확인되지 않았다. */
export type CheerCategory = string;

/** TODAY: 오늘 밤 12시에 사라짐 / TOMORROW: 내일 밤 12시에 사라짐 */
export type CheerExpiresIn = 'TODAY' | 'TOMORROW';

export interface ReceivedCheer {
  cheerId: number;
  sender: {
    userId: number;
    username: string;
    puppyType: PuppyType;
  };
  category: CheerCategory;
  message: string;
  receivedAt: string;
  expiresAt: string;
  expiresIn: CheerExpiresIn;
  isRead: boolean;
}

export interface ReceivedCheerList {
  count: number;
  cheers: ReceivedCheer[];
}

/** 친구 프로필 팝업. 음주 문구(drinkStatus)는 없으므로 친구 목록 데이터에서 가져온다. */
export interface FriendProfile {
  userId: number;
  username: string;
  puppyName: string;
  puppyType: PuppyType;
  level: number;
}

export interface FriendCode {
  code: string;
}

/**
 * 친구 요청 보내기 결과.
 * 상대가 이미 나에게 요청한 상태였다면 autoAccepted=true, status='ACCEPTED'로 즉시 친구가 된다.
 * 확인된 status 값은 'PENDING', 'ACCEPTED'뿐이다.
 */
export interface SendFriendRequestResult {
  requestId: number;
  status: string;
  autoAccepted: boolean;
}

/** 친구 요청 보내기 실패 코드 */
export type FriendRequestErrorCode =
  | 'FRIEND4041' // 없는 코드 · 상대가 NORMAL이 아님 · 차단 관계
  | 'FRIEND4001' // 내 코드
  | 'FRIEND4091' // 이미 친구
  | 'FRIEND4092' // 이미 요청을 보낸 상태
  | 'FRIEND4291'; // 코드 입력 실패 횟수 초과

export interface CheerTemplate {
  id: number;
  message: string;
}

export interface CheerTemplateCategory {
  category: CheerCategory;
  /** 화면에 보여줄 분류 이름 (장난/위로/응원) */
  label: string;
  templates: CheerTemplate[];
}

export interface CheerTemplateList {
  categories: CheerTemplateCategory[];
}

export interface SendCheerRequest {
  templateId: number;
  /** 친구 목록 cheer.targetDate 값을 그대로 보낸다 */
  targetDate: string;
}

export interface BlockedUser {
  userId: number;
  username: string;
  puppyName: string;
  level: number;
  puppyType: PuppyType;
  blockedAt: string;
}

export interface BlockList {
  count: number;
  blocks: BlockedUser[];
}

export type ComplaintReason =
  | 'INAPPROPRIATE_NICKNAME'
  | 'INAPPROPRIATE_PUPPY_NAME'
  | 'ABUSE_HARASSMENT'
  | 'SPAM_AD'
  | 'OTHER';

export interface ComplaintRequest {
  userId: number;
  reason: ComplaintReason;
  /** 직접 입력한 사유. 지금 디자인에는 입력 칸이 없어 null로 보낸다. */
  detail: string | null;
}
