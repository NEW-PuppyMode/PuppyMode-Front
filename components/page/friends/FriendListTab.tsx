import EmptyFriendsImage from '@/assets/images/friends/empty_friends.png';
import { FriendRow } from '@/components/page/friends/FriendRow';
import {
  HighlightFlash,
  useScrollIntoView,
} from '@/components/page/friends/HighlightFlash';
import { PillButton } from '@/components/page/friends/PillButton';
import {
  EmptyState,
  ErrorView,
  LoadingView,
  RefreshableList,
  usePullToRefresh,
} from '@/components/page/friends/StateViews';
import {
  useAcceptFriendRequestMutation,
  useRejectFriendRequestMutation,
} from '@/hooks/mutations/useSocialMutation';
import {
  useFriendsQuery,
  useReceivedFriendRequestsQuery,
} from '@/hooks/queries/useSocialQuery';
import type { Friend, ReceivedFriendRequest } from '@/types/models/social';
import type { PushHighlight } from '@/utils/pushLanding';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { getDrinkText, getDrinkTextColor } from './drinkText';

interface Props {
  /** 친구 초대하기 버튼 (친구가 한 명도 없을 때) */
  onPressInvite?: () => void;
  /** 응원하기 버튼 */
  onPressCheer?: (friend: Friend) => void;
  /** 친구 카드를 누르면 프로필 팝업 */
  onPressFriend?: (friend: Friend) => void;
  /** 받은 요청 카드를 누르면 프로필 팝업 (수락·거절 버튼은 따로 눌린다) */
  onPressRequest?: (request: ReceivedFriendRequest) => void;
  /** 푸시 알림을 눌러 들어온 시각. 이 시각 이후에 받은 목록에서 강조할 항목을 찾는다. */
  pushedAt?: number | null;
  /** 푸시로 들어왔을 때 강조할 항목. 이 탭은 kind가 friend(요청 수락)일 때만 쓴다. */
  highlight?: PushHighlight | null;
  /** 강조할 항목을 찾았거나(또는 목록에 없어서) 강조를 마쳤을 때 */
  onHighlightStart?: () => void;
}

const notifyFailed = () =>
  Alert.alert('요청을 처리하지 못했어요', '잠시 후 다시 시도해주세요.');

export function FriendListTab({
  onPressInvite,
  onPressCheer,
  onPressFriend,
  onPressRequest,
  pushedAt,
  highlight,
  onHighlightStart,
}: Props) {
  const friendsQuery = useFriendsQuery();
  const requestsQuery = useReceivedFriendRequestsQuery();
  const { mutate: accept } = useAcceptFriendRequestMutation();
  const { mutate: reject } = useRejectFriendRequestMutation();

  const friends = friendsQuery.data?.friends ?? [];
  const requests = requestsQuery.data?.requests ?? [];

  // 요청 수락 푸시로 들어왔으면 친구 화면이 다시 요청한 친구 목록(또는 그 실패)을 받은 뒤
  // 그 친구를 찾아 잠깐 강조한다. 목록에 없으면(삭제·차단 등) 화면만 옮기고 강조는 하지 않는다.
  // 친구 요청 푸시는 강조하지 않는다. 받은 요청은 늘 맨 위에 있고, 모두 처리해야 할 항목이라
  // 그중 하나만 도드라지게 하지 않는다.
  const { scrollControl, scrollIntoView } = useScrollIntoView();
  const [flash, setFlash] = useState<{ userId: number; token: number } | null>(
    null,
  );
  const isWaitingPushRefresh =
    pushedAt != null &&
    friendsQuery.dataUpdatedAt < pushedAt &&
    friendsQuery.errorUpdatedAt < pushedAt;
  const friendsData = friendsQuery.data;
  useEffect(() => {
    if (highlight?.kind !== 'friend' || !friendsData || isWaitingPushRefresh)
      return;
    if (friendsData.friends.some((f) => f.userId === highlight.userId))
      setFlash({ userId: highlight.userId, token: pushedAt ?? Date.now() });
    // 찾았든 못 찾았든 한 번으로 끝낸다. (친구 화면이 highlight를 비운다)
    onHighlightStart?.();
  }, [highlight, isWaitingPushRefresh, friendsData, pushedAt, onHighlightStart]);

  const isLoading = friendsQuery.isLoading || requestsQuery.isLoading;
  const isError = friendsQuery.isError || requestsQuery.isError;
  const refetchAll = () =>
    Promise.all([friendsQuery.refetch(), requestsQuery.refetch()]);
  const { refreshing: isRefreshing, onRefresh } =
    usePullToRefresh(refetchAll);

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
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <RefreshableList
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      scrollControl={scrollControl}
    >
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
                  onPress={() => onPressRequest?.(request)}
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
              <HighlightFlash
                key={friend.userId}
                flashToken={
                  flash?.userId === friend.userId ? flash.token : null
                }
                onStart={scrollIntoView}
              >
                <FriendRow
                  username={friend.username}
                  puppyName={friend.puppyName}
                  level={friend.level}
                  puppyType={friend.puppyType}
                  subText={getDrinkText(friend.drinkStatus)}
                  subTextColor={getDrinkTextColor(friend.drinkStatus)}
                  onPress={() => onPressFriend?.(friend)}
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
              </HighlightFlash>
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
