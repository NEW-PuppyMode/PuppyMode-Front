import type { FriendsTabKey } from '@/components/page/friends/FriendsTabs';
import { router } from 'expo-router';

/**
 * 푸시 알림을 눌렀을 때 data.landing 값에 따라 화면을 옮긴다.
 *
 * - friend_request(친구 요청), friend_list(요청 수락) → 친구 목록 탭 (받은 요청도 이 탭 위쪽에 있다)
 * - cheers_received(응원) → 받은 응원 탭
 *
 * 앱이 꺼져 있다가 알림으로 열리면 로그인·약관·온보딩 판정(app/index.tsx)을 건너뛰면 안 되므로
 * 바로 옮기지 않고 저장해 둔다. 홈이 화면에 뜨면 consumePendingLanding으로 그때 옮긴다.
 */

const LANDING_TO_TAB: Record<string, FriendsTabKey> = {
  friend_request: 'friends',
  friend_list: 'friends',
  cheers_received: 'cheers',
};

let pendingTab: FriendsTabKey | null = null;
/** 홈에 한 번이라도 도착했으면 true. 그 뒤로는 바로 옮겨도 된다. */
let isNavigationReady = false;
/** 친구 화면이 떠 있으면 등록된다. 새로 쌓지 않고 탭만 바꾼다. */
let friendsTabListener: ((tab: FriendsTabKey) => void) | null = null;
/** 같은 알림이 여러 경로(FCM·notifee)로 들어와 두 번 옮기지 않도록 */
let lastHandledId: string | null = null;

const navigateToFriends = (tab: FriendsTabKey) => {
  if (friendsTabListener) {
    // 친구 화면 위에 다른 화면(차단 관리 등)이 있으면 걷어내고 탭을 바꾼다.
    router.dismissTo('/friends');
    friendsTabListener(tab);
    return;
  }
  router.push({ pathname: '/friends', params: { tab } });
};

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

  if (isNavigationReady) navigateToFriends(tab);
  else pendingTab = tab;
}

/** 홈이 화면에 뜬 뒤 부른다. 저장해 둔 이동이 있으면 그때 옮긴다. */
export function consumePendingLanding() {
  isNavigationReady = true;
  if (!pendingTab) return;
  const tab = pendingTab;
  pendingTab = null;
  navigateToFriends(tab);
}

/** 친구 화면이 떠 있는 동안 알림이 오면 탭만 바꾸도록 등록한다. 해제 함수를 돌려준다. */
export function subscribeFriendsTab(listener: (tab: FriendsTabKey) => void) {
  friendsTabListener = listener;
  return () => {
    if (friendsTabListener === listener) friendsTabListener = null;
  };
}

export const isFriendsTabKey = (value: unknown): value is FriendsTabKey =>
  value === 'friends' || value === 'cheers';
