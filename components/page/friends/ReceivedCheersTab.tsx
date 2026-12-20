import EmptyCheersImage from '@/assets/images/friends/empty_cheers.png';
import { CheerCard } from '@/components/page/friends/CheerCard';
import {
  HighlightFlash,
  useScrollIntoView,
} from '@/components/page/friends/HighlightFlash';
import {
  EmptyState,
  ErrorView,
  LoadingView,
  RefreshableList,
  usePullToRefresh,
} from '@/components/page/friends/StateViews';
import { useReadReceivedCheersMutation } from '@/hooks/mutations/useSocialMutation';
import {
  useFriendsQuery,
  useReceivedCheersQuery,
} from '@/hooks/queries/useSocialQuery';
import type { ReceivedCheer } from '@/types/models/social';
import type { PushHighlight } from '@/utils/pushLanding';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  /** 친구 초대하기 버튼 (친구가 한 명도 없을 때) */
  onPressInvite?: () => void;
  /**
   * 푸시 알림을 눌러 들어온 시각. 이 시각 이후에 받은 목록으로 새 응원을 정하고 읽음 처리한다.
   * (캐시에 남은 예전 목록에는 방금 온 응원이 없다)
   */
  pushedAt?: number | null;
  /** 푸시로 들어왔을 때 강조할 항목. 이 탭은 kind가 cheer일 때만 쓴다. */
  highlight?: PushHighlight | null;
  /** 강조할 항목을 찾았거나(또는 목록에 없어서) 강조를 마쳤을 때 */
  onHighlightStart?: () => void;
}

/** 강조할 응원: 그 사람이 보낸 응원 중 가장 최근 것 (푸시는 마지막 응원에 대해 온다) */
const findLatestCheerFrom = (cheers: ReceivedCheer[], userId: number) =>
  cheers
    .filter((c) => c.sender.userId === userId)
    .reduce<ReceivedCheer | undefined>(
      (latest, c) => (!latest || c.receivedAt > latest.receivedAt ? c : latest),
      undefined,
    );

/**
 * 서버는 오늘 도착 → 어제 도착 순으로 한 목록에 내려주고, 묶음은 화면에서 나눈다.
 * 오늘 도착한 응원은 내일 밤, 어제 도착한 응원은 오늘 밤 12시에 사라진다.
 */
const SECTIONS = [
  {
    expiresIn: 'TOMORROW',
    title: '오늘 도착한 응원',
    expiryText: '내일 밤 12시에 사라져요',
    expiryColor: '#C1C1C1',
  },
  {
    expiresIn: 'TODAY',
    title: '어제 도착한 응원',
    expiryText: '오늘 밤 12시에 사라져요',
    expiryColor: '#FE877C',
  },
] as const;

export function ReceivedCheersTab({
  onPressInvite,
  pushedAt,
  highlight,
  onHighlightStart,
}: Props) {
  const cheersQuery = useReceivedCheersQuery();
  // 빈 화면 문구가 친구 유무에 따라 달라서 친구 목록도 본다. (친구 목록 탭과 캐시 공유)
  const friendsQuery = useFriendsQuery();
  const { mutate: readCheers } = useReadReceivedCheersMutation();

  // 탭에 들어왔을 때 안 읽은 응원 id. 읽음 처리하면 목록의 isRead가 바로 true로 바뀌므로,
  // 처리하기 전에 기억해 두고 이번 방문 동안은 이것으로 강조한다.
  const [newCheerIds, setNewCheerIds] = useState<Set<number> | null>(null);
  const loadedCheers = cheersQuery.data?.cheers;

  // 목록을 받은 뒤에 한 번만 읽음 처리한다. (탭 배지·홈 빨간 점이 사라짐)
  // 받기 전에 처리하면 읽음 처리가 첫 조회를 취소해 안 읽은 응원을 볼 수 없다.
  // 탭을 바꾸면 이 컴포넌트가 새로 그려지므로 탭에 들어올 때마다 다시 기억한다.
  // 푸시로 들어왔으면 친구 화면이 다시 요청한 목록(또는 그 실패)이 올 때까지 기다린다.
  const isWaitingPushRefresh =
    pushedAt != null &&
    cheersQuery.dataUpdatedAt < pushedAt &&
    cheersQuery.errorUpdatedAt < pushedAt;
  useEffect(() => {
    if (newCheerIds || !loadedCheers || isWaitingPushRefresh) return;
    setNewCheerIds(
      new Set(loadedCheers.filter((c) => !c.isRead).map((c) => c.cheerId)),
    );
    readCheers();
  }, [loadedCheers, newCheerIds, isWaitingPushRefresh, readCheers]);

  // 새 응원 카드를 누르면 그 카드만 읽은 카드로 바꾼다. 서버 읽음 처리는 탭에 들어올 때 이미 했다.
  // 새 응원을 정하기 전(푸시 새로고침 대기 중)에는 null을 채우면 읽음 처리가 건너뛰어지므로 무시한다.
  const markCheerSeen = useCallback((cheerId: number) => {
    setNewCheerIds((prev) => {
      if (!prev?.has(cheerId)) return prev;
      const next = new Set(prev);
      next.delete(cheerId);
      return next;
    });
  }, []);

  // 푸시로 들어왔으면 새 목록을 받은 뒤 그 사람의 응원을 찾아 잠깐 강조한다.
  // 목록에 없으면(삭제·차단 등) 화면만 옮기고 강조는 하지 않는다.
  const { scrollControl, scrollIntoView } = useScrollIntoView();
  const [flash, setFlash] = useState<{ cheerId: number; token: number } | null>(
    null,
  );
  useEffect(() => {
    if (highlight?.kind !== 'cheer' || !loadedCheers || isWaitingPushRefresh)
      return;
    const target = findLatestCheerFrom(loadedCheers, highlight.userId);
    if (target)
      setFlash({ cheerId: target.cheerId, token: pushedAt ?? Date.now() });
    onHighlightStart?.();
  }, [highlight, loadedCheers, isWaitingPushRefresh, pushedAt, onHighlightStart]);

  const cheers = loadedCheers ?? [];
  const hasFriends = (friendsQuery.data?.count ?? 0) > 0;

  const isLoading = cheersQuery.isLoading || friendsQuery.isLoading;
  const refetchAll = () =>
    Promise.all([cheersQuery.refetch(), friendsQuery.refetch()]);
  // 당겨서 새로고침하면 모든 카드를 읽은 카드로 보여준다.
  // 그 사이 새로 온 응원은 서버에 아직 안 읽음이라, 화면에서만 읽음으로 바꾸면
  // 다음에 들어올 때 다시 안 읽음으로 나오므로 읽음 처리도 다시 보낸다.
  const refreshAndReadAll = async () => {
    const [cheersResult] = await refetchAll();
    setNewCheerIds(new Set());
    if (cheersResult.data?.cheers.some((c) => !c.isRead)) readCheers();
  };
  const { refreshing: isRefreshing, onRefresh } =
    usePullToRefresh(refreshAndReadAll);

  if (isLoading) return <LoadingView />;

  if (cheersQuery.isError) {
    return (
      <ErrorView message='받은 응원을 불러오지 못했어요' onRetry={refetchAll} />
    );
  }

  if (cheers.length === 0) {
    return hasFriends ? (
      <EmptyState
        image={EmptyCheersImage}
        title='아직 받은 응원이 없어요'
        description='친구가 보낸 응원은 다음 날까지 보여요'
        refreshing={isRefreshing}
        onRefresh={onRefresh}
      />
    ) : (
      <EmptyState
        image={EmptyCheersImage}
        title='아직 함께하는 친구가 없어요'
        description='친구를 초대하면 응원을 주고받을 수 있어요'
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
      <View style={styles.sections}>
        {SECTIONS.map((section) => {
          const items = cheers.filter((c) => c.expiresIn === section.expiresIn);
          if (items.length === 0) return null;
          return (
            <CheerSection
              key={section.expiresIn}
              title={section.title}
              expiryText={section.expiryText}
              expiryColor={section.expiryColor}
              cheers={items}
              newCheerIds={newCheerIds}
              onPressCheer={markCheerSeen}
              flash={flash}
              onFlashStart={scrollIntoView}
            />
          );
        })}
      </View>
    </RefreshableList>
  );
}

function CheerSection({
  title,
  expiryText,
  expiryColor,
  cheers,
  newCheerIds,
  onPressCheer,
  flash,
  onFlashStart,
}: {
  title: string;
  expiryText: string;
  expiryColor: string;
  cheers: ReceivedCheer[];
  newCheerIds: Set<number> | null;
  onPressCheer: (cheerId: number) => void;
  flash: { cheerId: number; token: number } | null;
  onFlashStart: (view: View, done: (scrolled: boolean) => void) => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={[styles.sectionExpiry, { color: expiryColor }]}>
          {expiryText}
        </Text>
      </View>
      <View style={styles.list}>
        {cheers.map((cheer) => (
          <HighlightFlash
            key={cheer.cheerId}
            flashToken={flash?.cheerId === cheer.cheerId ? flash.token : null}
            onStart={onFlashStart}
          >
            <CheerCard
              cheer={cheer}
              // 새 응원을 정하기 전(푸시 새로고침 대기 중)에는 목록의 isRead를 그대로 보여준다.
              isNew={
                newCheerIds ? newCheerIds.has(cheer.cheerId) : !cheer.isRead
              }
              onPress={() => onPressCheer(cheer.cheerId)}
            />
          </HighlightFlash>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    rowGap: 32,
  },
  section: {
    rowGap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    color: '#555555',
  },
  sectionExpiry: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
  },
  list: {
    rowGap: 10,
  },
});
