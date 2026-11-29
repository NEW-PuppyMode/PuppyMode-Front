import EmptyFriendsImage from '@/assets/images/friends/empty_friends.png';
import { FriendRow } from '@/components/page/friends/FriendRow';
import { PillButton } from '@/components/page/friends/PillButton';
import {
  EmptyState,
  ErrorView,
  LoadingView,
  RefreshableList,
} from '@/components/page/friends/StateViews';
import {
  useAcceptFriendRequestMutation,
  useRejectFriendRequestMutation,
} from '@/hooks/mutations/useSocialMutation';
import {
  useFriendsQuery,
  useReceivedFriendRequestsQuery,
} from '@/hooks/queries/useSocialQuery';
import type { DrinkStatus, Friend } from '@/types/models/social';
import { withSubjectParticle } from '@/utils/korean';
import { Alert, StyleSheet, Text, View } from 'react-native';

interface Props {
  /** 친구 초대하기 버튼 (친구가 한 명도 없을 때) */
  onPressInvite?: () => void;
  /** 응원하기 버튼 */
  onPressCheer?: (friend: Friend) => void;
}

/** 음주 문구. 강아지가 아니라 사용자가 마신 것이므로 사용자 이름을 쓴다. */
const getDrinkText = (status: DrinkStatus, username: string) => {
  const subject = withSubjectParticle(username);
  switch (status) {
    case 'DRANK_TODAY':
      return `${subject} 오늘 한 잔 했어요`;
    case 'DRANK_YESTERDAY':
      return `${subject} 어제 한 잔 했어요`;
    case 'NOT_DRANK':
      return `${subject} 오늘은 술을 안 마셨어요`;
    default:
      return null;
  }
};

const notifyFailed = () =>
  Alert.alert('요청을 처리하지 못했어요', '잠시 후 다시 시도해주세요.');

export function FriendListTab({ onPressInvite, onPressCheer }: Props) {
  const friendsQuery = useFriendsQuery();
  const requestsQuery = useReceivedFriendRequestsQuery();
  const { mutate: accept } = useAcceptFriendRequestMutation();
  const { mutate: reject } = useRejectFriendRequestMutation();

  const friends = friendsQuery.data?.friends ?? [];
  const requests = requestsQuery.data?.requests ?? [];

  const isLoading = friendsQuery.isLoading || requestsQuery.isLoading;
  const isError = friendsQuery.isError || requestsQuery.isError;
  const isRefreshing =
    (friendsQuery.isRefetching || requestsQuery.isRefetching) && !isLoading;

  const refetchAll = () => {
    friendsQuery.refetch();
    requestsQuery.refetch();
  };

  if (isLoading) return <LoadingView />;

  if (isError) {
    return (
      <ErrorView message='친구 목록을 불러오지 못했어요' onRetry={refetchAll} />
    );
  }

  // 받은 요청도 친구도 없을 때: 친구 초대 안내
  if (friends.length === 0 && requests.length === 0) {
    return (
      <EmptyState
        image={EmptyFriendsImage}
        title='아직 함께하는 친구가 없어요'
        description='친구를 초대하고 서로 응원해봐요'
        action={{ label: '친구 초대하기', onPress: onPressInvite }}
        refreshing={isRefreshing}
        onRefresh={refetchAll}
      />
    );
  }

  return (
    <RefreshableList refreshing={isRefreshing} onRefresh={refetchAll}>
      {/* 받은 요청: 없으면 섹션과 구분선을 통째로 숨긴다. */}
      {requests.length > 0 && (
        <>
          <View style={styles.section}>
            <SectionTitle title='받은 요청' count={requests.length} />
            <View style={styles.list}>
              {requests.map((request) => (
                <FriendRow
                  key={request.requestId}
                  username={request.username}
                  puppyName={request.puppyName}
                  level={request.level}
                  puppyType={request.puppyType}
                  right={
                    <View style={styles.buttons}>
                      <PillButton
                        label='수락'
                        onPress={() =>
                          accept(request.requestId, { onError: notifyFailed })
                        }
                      />
                      <PillButton
                        label='거절'
                        variant='gray'
                        onPress={() =>
                          reject(request.requestId, { onError: notifyFailed })
                        }
                      />
                    </View>
                  }
                />
              ))}
            </View>
          </View>
          <View style={styles.divider} />
        </>
      )}

      <View style={styles.section}>
        <SectionTitle title='내 친구' count={friends.length} />
        {friends.length === 0 ? (
          <View style={styles.emptyHint}>
            <Text style={styles.emptyHintText}>요청을 수락하면 친구가 돼요</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {friends.map((friend) => (
              <FriendRow
                key={friend.userId}
                username={friend.username}
                puppyName={friend.puppyName}
                level={friend.level}
                puppyType={friend.puppyType}
                subText={getDrinkText(friend.drinkStatus, friend.username)}
                subTextColor={
                  friend.drinkStatus === 'NOT_DRANK' ? '#868686' : '#0FD380'
                }
                right={
                  friend.cheer.state === 'ACTIVE' ? (
                    <PillButton
                      label='응원하기'
                      onPress={() => onPressCheer?.(friend)}
                    />
                  ) : friend.cheer.state === 'SENT' ? (
                    <PillButton label='응원 보냄' variant='disabled' />
                  ) : null
                }
              />
            ))}
          </View>
        )}
      </View>
    </RefreshableList>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{title}</Text>
      <Text style={[styles.sectionTitleText, styles.sectionCount]}>
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    rowGap: 8,
  },
  sectionTitle: {
    flexDirection: 'row',
    columnGap: 8,
  },
  sectionTitleText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    color: '#777777',
  },
  sectionCount: {
    color: '#4DE3A3',
  },
  list: {
    rowGap: 12,
  },
  buttons: {
    flexDirection: 'row',
    columnGap: 8,
  },
  divider: {
    height: 1,
    marginVertical: 35,
    backgroundColor: '#EBEBEB',
  },
  emptyHint: {
    alignItems: 'center',
    paddingVertical: 20,
    borderRadius: 8,
    backgroundColor: '#F8F8F8',
  },
  emptyHintText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#777777',
  },
});
