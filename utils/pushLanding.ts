import type { FriendsTabKey } from '@/components/page/friends/FriendsTabs';
import { router } from 'expo-router';

/**
 * 푸시 알림을 눌렀을 때 data.landing 값에 따라 화면을 옮긴다.
 *
 * - friend_request(친구 요청), friend_list(요청 수락) → 친구 목록 탭 (받은 요청도 이 탭 위쪽에 있다)
 * - cheers_received(응원) → 받은 응원 탭
 *
 * data.type·data.senderId가 있으면 그 사람의 항목을 잠깐 강조한다. (getPushHighlight)
 *
 * 앱이 꺼져 있다가 알림으로 열리면 로그인·약관·온보딩 판정(app/index.tsx)을 건너뛰면 안 되므로
 * 바로 옮기지 않고 저장해 둔다. 홈이 화면에 뜨면 consumePendingLanding으로 그때 옮긴다.
 */

const LANDING_TO_TAB: Record<string, FriendsTabKey> = {
  friend_request: 'friends',
  friend_list: 'friends',
  cheers_received: 'cheers',
};

/**
 * 푸시로 들어왔을 때 강조할 항목.
 * - cheer: 받은 응원 중 그 사람이 보낸 것
 * - friend: 친구 목록의 그 사람 (요청 수락)
 *
 * 친구 요청(friend_request)은 강조하지 않는다. 받은 요청은 늘 맨 위에 있고
 * 모두 처리해야 할 항목이라 그중 하나만 도드라지게 하지 않는다.
 */
export type PushHighlight = {
  kind: 'cheer' | 'friend';
  userId: number;
};

const TYPE_TO_HIGHLIGHT_KIND: Record<string, PushHighlight['kind']> = {
  cheer: 'cheer',
  friend_accepted: 'friend',
};

/** 서버 data의 type·senderId(문자열)로 강조할 항목을 정한다. 모르는 값이면 null. */
export function getPushHighlight(
  type: unknown,
  senderId: unknown,
): PushHighlight | null {
  if (typeof type !== 'string') return null;
  const kind = TYPE_TO_HIGHLIGHT_KIND[type];
  const userId = Number(senderId);
  if (!kind || senderId == null || senderId === '' || !Number.isFinite(userId))
    return null;
  return { kind, userId };
}

type FriendsLanding = {
  tab: FriendsTabKey;
  /** 친구 화면으로 넘길 서버 값 그대로 (화면에서 getPushHighlight로 해석한다) */
  type?: string;
  senderId?: string;
};

let pendingLanding: FriendsLanding | null = null;
/** 홈에 한 번이라도 도착했으면 true. 그 뒤로는 바로 옮겨도 된다. */
let isNavigationReady = false;
/** 친구 화면이 떠 있으면 등록된다. 새로 쌓지 않고 탭만 바꾼다. */
let friendsTabListener:
  | ((tab: FriendsTabKey, highlight: PushHighlight | null) => void)
  | null = null;
/** 같은 알림이 여러 경로(FCM·notifee)로 들어와 두 번 옮기지 않도록 */
let lastHandledId: string | null = null;

const navigateToFriends = ({ tab, type, senderId }: FriendsLanding) => {
  if (friendsTabListener) {
    // 친구 화면 위에 다른 화면(차단 관리 등)이 있으면 걷어내고 탭을 바꾼다.
    router.dismissTo('/friends');
    friendsTabListener(tab, getPushHighlight(type, senderId));
    return;
  }
  router.push({ pathname: '/friends', params: { tab, type, senderId } });
};

const asString = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

/** 알림의 data를 받아 화면을 옮긴다. landing이 없거나 모르는 값이면 아무것도 안 한다. */
export function handlePushLanding(
  data: Record<string, unknown> | undefined,
  notificationId?: string,
) {
  const landing = data?.landing;
  if (typeof landing !== 'string') return;
  const tab = LANDING_TO_TAB[landing];
  if (!tab) return;

  if (notificationId) {
    if (notificationId === lastHandledId) return;
    lastHandledId = notificationId;
  }

  const next: FriendsLanding = {
    tab,
    type: asString(data?.type),
    senderId: asString(data?.senderId),
  };
  if (isNavigationReady) navigateToFriends(next);
  else pendingLanding = next;
}

/** 홈이 화면에 뜬 뒤 부른다. 저장해 둔 이동이 있으면 그때 옮긴다. */
export function consumePendingLanding() {
  isNavigationReady = true;
  if (!pendingLanding) return;
  const next = pendingLanding;
  pendingLanding = null;
  navigateToFriends(next);
}

/** 친구 화면이 떠 있는 동안 알림이 오면 탭만 바꾸도록 등록한다. 해제 함수를 돌려준다. */
export function subscribeFriendsTab(
  listener: (tab: FriendsTabKey, highlight: PushHighlight | null) => void,
) {
  friendsTabListener = listener;
  return () => {
    if (friendsTabListener === listener) friendsTabListener = null;
  };
}

export const isFriendsTabKey = (value: unknown): value is FriendsTabKey =>
  value === 'friends' || value === 'cheers';
