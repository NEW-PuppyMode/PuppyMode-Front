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

/** 친구 옆에 표시하는 음주 문구 상태 */
export type DrinkStatus =
  | 'DRANK_TODAY'
  | 'DRANK_YESTERDAY'
  | 'NOT_DRANK'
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
