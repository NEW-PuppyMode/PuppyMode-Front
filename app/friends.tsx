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
import { useSocialSummaryQuery } from '@/hooks/queries/useSocialQuery';
import type { Friend } from '@/types/models/social';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 친구 화면: 친구 목록 / 받은 응원 탭
export default function FriendsScreen() {
  const [tab, setTab] = useState<FriendsTabKey>('friends');
  const { data: summary } = useSocialSummaryQuery();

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
          />
        ) : (
          <ReceivedCheersTab onPressInvite={openAddFriend} />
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
