import BlockLightIcon from '@/assets/icons/friends/ic_block_light.svg';
import UserOffIcon from '@/assets/icons/setting/ic_user_off.svg';
import NavHeader from '@/components/common/NavHeader';
import { FriendRow } from '@/components/page/friends/FriendRow';
import { NoticeCard } from '@/components/page/friends/NoticeCard';
import { PillButton } from '@/components/page/friends/PillButton';
import { SocialModal } from '@/components/page/friends/SocialModal';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '@/components/page/friends/StateViews';
import { useUnblockUserMutation } from '@/hooks/mutations/useSocialMutation';
import { useBlocksQuery } from '@/hooks/queries/useSocialQuery';
import type { BlockedUser } from '@/types/models/social';
import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

/** 설정 > 친구 차단 관리. 차단한 사람 목록과 차단 해제 */
export default function BlockedFriendsScreen() {
  const { bottom } = useSafeAreaInsets();
  const { data, isLoading, isError, isRefetching, refetch } = useBlocksQuery();
  const { mutate: unblock } = useUnblockUserMutation();
  // 차단 해제 팝업을 띄운 사람. 없으면 팝업을 닫은 상태
  const [target, setTarget] = useState<BlockedUser | null>(null);

  const handleUnblock = () => {
    if (!target) return;
    // 목록에서 바로 빼므로 응답을 기다리지 않고 팝업을 닫는다. 실패하면 목록이 되돌아온다.
    unblock(target.userId, {
      onError: () =>
        Alert.alert('차단을 해제하지 못했어요', '잠시 후 다시 시도해주세요.'),
    });
    setTarget(null);
  };

  const renderContent = () => {
    if (isLoading) return <LoadingView />;
    if (isError) {
      return (
        <ErrorView
          message='차단 목록을 불러오지 못했어요'
          onRetry={() => refetch()}
        />
      );
    }
    const blocks = data?.blocks ?? [];
    if (blocks.length === 0) {
      return (
        <EmptyState
          icon={<UserOffIcon width={36} height={36} />}
          title='차단한 친구가 없어요'
          description='차단한 친구가 생기면 여기에 표시돼요'
          refreshing={isRefetching}
          onRefresh={refetch}
        />
      );
    }
    return (
      // 하단 안전 영역은 비워두지 않으므로 끝에 그만큼 여백을 더한다.
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottom + 40 }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        {blocks.map((user) => (
          <FriendRow
            key={user.userId}
            username={user.username}
            puppyName={user.puppyName}
            level={user.level}
            puppyType={user.puppyType}
            style={styles.row}
            right={
              <PillButton
                label='차단 해제'
                variant='neutral'
                onPress={() => setTarget(user)}
              />
            }
          />
        ))}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <NavHeader title='친구 차단 관리' />
      {renderContent()}

      <SocialModal visible={target !== null} onClose={() => setTarget(null)}>
        {target && (
          <NoticeCard
            tone='green'
            icon={<BlockLightIcon width={24} height={24} />}
            title={`${target.username} 님을 차단 해제할까요?`}
            description={
              '차단을 해제해도 친구 관계는 복구되지 않아요\n다시 친구가 되려면 친구 요청을 새로 보내야 해요'
            }
            secondary={{ label: '닫기', onPress: () => setTarget(null) }}
            primary={{ label: '차단 해제', onPress: handleUnblock }}
          />
        )}
      </SocialModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // 친구 화면의 둥근 카드와 달리, 화면 폭 전체를 쓰고 줄 사이를 선으로 나눈다. (디자인 값)
  row: {
    paddingHorizontal: 20,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F8F8',
  },
});
