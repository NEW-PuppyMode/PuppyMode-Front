import { FriendListTab } from '@/components/page/friends/FriendListTab';
import { FriendsHeader } from '@/components/page/friends/FriendsHeader';
import { ReceivedCheersTab } from '@/components/page/friends/ReceivedCheersTab';
import {
  FriendsTabs,
  type FriendsTabKey,
} from '@/components/page/friends/FriendsTabs';
import { useSocialSummaryQuery } from '@/hooks/queries/useSocialQuery';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 친구 화면: 친구 목록 / 받은 응원 탭
export default function FriendsScreen() {
  const [tab, setTab] = useState<FriendsTabKey>('friends');
  const { data: summary } = useSocialSummaryQuery();

  // TODO(7단계): + 버튼·친구 초대하기 → 친구 추가 팝업
  const openAddFriend = () => {};
  // TODO(6단계): 응원하기 → 응원 보내기 팝업
  const openCheer = () => {};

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
            onPressCheer={openCheer}
          />
        ) : (
          <ReceivedCheersTab onPressInvite={openAddFriend} />
        )}
      </View>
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
