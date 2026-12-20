import { AddFriendModal } from '@/components/page/friends/AddFriendModal';
import { FriendListTab } from '@/components/page/friends/FriendListTab';
import {
  FriendProfileModal,
  type ProfileTarget,
} from '@/components/page/friends/FriendProfileModal';
import { FriendsHeader } from '@/components/page/friends/FriendsHeader';
import { ReceivedCheersTab } from '@/components/page/friends/ReceivedCheersTab';
import { SendCheerModal } from '@/components/page/friends/SendCheerModal';
import { Toast } from '@/components/page/friends/Toast';
import {
  FriendsTabs,
  type FriendsTabKey,
} from '@/components/page/friends/FriendsTabs';
import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import { useSocialSummaryQuery } from '@/hooks/queries/useSocialQuery';
import type { Friend } from '@/types/models/social';
import {
  getPushHighlight,
  isFriendsTabKey,
  subscribeFriendsTab,
  type PushHighlight,
} from '@/utils/pushLanding';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 친구 화면: 친구 목록 / 받은 응원 탭
export default function FriendsScreen() {
  // 푸시 알림으로 들어오면 tab 파라미터로 열 탭이 정해진다. (utils/pushLanding.ts)
  // type·senderId가 있으면 그 사람의 항목을 잠깐 강조한다.
  const params = useLocalSearchParams<{
    tab?: string;
    type?: string;
    senderId?: string;
  }>();
  const [tab, setTab] = useState<FriendsTabKey>(
    isFriendsTabKey(params.tab) ? params.tab : 'friends',
  );
  const { data: summary } = useSocialSummaryQuery();

  // 알림으로 들어왔으면 캐시가 남아 있어도 새 요청·응원이 보이도록 다시 불러온다.
  const queryClient = useQueryClient();
  const refreshSocial = useCallback(() => {
    [
      QUERY_KEYS.socialSummary,
      QUERY_KEYS.friends,
      QUERY_KEYS.receivedFriendRequests,
      QUERY_KEYS.receivedCheers,
    ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
  }, [queryClient]);

  const openedFromPush = isFriendsTabKey(params.tab);
  // 마지막으로 푸시 알림을 눌러 들어온 시각. 받은 응원 탭은 이 시각 이후에 받은 목록으로
  // 새 응원을 정하고 읽음 처리한다. 값이 바뀌면 탭을 새로 그려 이번 방문을 처음부터 다시 센다.
  // (이미 받은 응원 탭을 보고 있었으면 읽음 처리를 다시 하지 않아 방금 온 응원이 안 읽음으로 남았다)
  const [pushedAt, setPushedAt] = useState<number | null>(() =>
    openedFromPush ? Date.now() : null,
  );
  // 푸시로 들어왔을 때 강조할 항목. 탭이 강조를 시작하면 비워서, 탭을 오가도 다시 강조하지 않는다.
  const [highlight, setHighlight] = useState<PushHighlight | null>(() =>
    openedFromPush ? getPushHighlight(params.type, params.senderId) : null,
  );
  const clearHighlight = useCallback(() => setHighlight(null), []);
  useEffect(() => {
    if (openedFromPush) refreshSocial();
    // 화면에 처음 들어올 때만 본다.
  }, []);

  // 친구 화면을 보고 있는 중에 알림을 누르면 화면을 새로 쌓지 않고 탭만 바꾼다.
  useEffect(
    () =>
      subscribeFriendsTab((nextTab, nextHighlight) => {
        setTab(nextTab);
        setPushedAt(Date.now());
        setHighlight(nextHighlight);
        refreshSocial();
      }),
    [refreshSocial],
  );

  // + 버튼·친구 초대하기 → 친구 추가 팝업
  const [isAddFriendOpen, setAddFriendOpen] = useState(false);
  const openAddFriend = () => setAddFriendOpen(true);
  // 친구 요청 결과·친구 삭제 안내 (임시 토스트)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hideToast = useCallback(() => setToastMessage(null), []);
  // 응원 보내기 팝업 대상. null이면 닫힘
  const [cheerTarget, setCheerTarget] = useState<Friend | null>(null);
  // 프로필 팝업 대상(친구 또는 받은 요청). null이면 닫힘 (차단·신고 단계도 이 팝업 안에서 이어진다)
  const [profileTarget, setProfileTarget] = useState<ProfileTarget | null>(
    null,
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FriendsHeader onPressAdd={openAddFriend} />
      <FriendsTabs
        selected={tab}
        onSelect={setTab}
        unreadCheerCount={summary?.unreadCheerCount ?? 0}
      />
      <View style={styles.body}>
        {tab === 'friends' ? (
          <FriendListTab
            onPressInvite={openAddFriend}
            onPressCheer={setCheerTarget}
            onPressFriend={(friend) =>
              setProfileTarget({ kind: 'friend', friend })
            }
            onPressRequest={(request) =>
              setProfileTarget({ kind: 'request', request })
            }
            pushedAt={pushedAt}
            highlight={highlight}
            onHighlightStart={clearHighlight}
          />
        ) : (
          <ReceivedCheersTab
            key={pushedAt ?? 'default'}
            onPressInvite={openAddFriend}
            pushedAt={pushedAt}
            highlight={highlight}
            onHighlightStart={clearHighlight}
          />
        )}
      </View>

      <SendCheerModal
        friend={cheerTarget}
        onClose={() => setCheerTarget(null)}
      />
      <FriendProfileModal
        target={profileTarget}
        onClose={() => setProfileTarget(null)}
        onFriendDeleted={() => setToastMessage('친구를 삭제했어요')}
      />
      <AddFriendModal
        visible={isAddFriendOpen}
        onClose={() => setAddFriendOpen(false)}
        onRequested={setToastMessage}
      />
      <Toast message={toastMessage} onHide={hideToast} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  body: {
    flex: 1,
  },
});
