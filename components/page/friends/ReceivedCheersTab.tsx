import EmptyCheersImage from '@/assets/images/friends/empty_cheers.png';
import { CheerCard } from '@/components/page/friends/CheerCard';
import {
  EmptyState,
  ErrorView,
  LoadingView,
  RefreshableList,
} from '@/components/page/friends/StateViews';
import { useReadReceivedCheersMutation } from '@/hooks/mutations/useSocialMutation';
import {
  useFriendsQuery,
  useReceivedCheersQuery,
} from '@/hooks/queries/useSocialQuery';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

interface Props {
  /** 친구 초대하기 버튼 (친구가 한 명도 없을 때) */
  onPressInvite?: () => void;
}

export function ReceivedCheersTab({ onPressInvite }: Props) {
  const cheersQuery = useReceivedCheersQuery();
  // 빈 화면 문구가 친구 유무에 따라 달라서 친구 목록도 본다. (친구 목록 탭과 캐시 공유)
  const friendsQuery = useFriendsQuery();
  const { mutate: readCheers } = useReadReceivedCheersMutation();

  // 탭에 들어올 때마다 안 읽은 응원을 모두 읽음 처리한다. (탭 배지·홈 빨간 점이 사라짐)
  // 탭을 바꾸면 이 컴포넌트가 새로 그려지므로 마운트 시점 = 탭 진입 시점이다.
  useEffect(() => {
    readCheers();
  }, [readCheers]);

  const cheers = cheersQuery.data?.cheers ?? [];
  const hasFriends = (friendsQuery.data?.count ?? 0) > 0;

  const isLoading = cheersQuery.isLoading || friendsQuery.isLoading;
  const isRefreshing =
    (cheersQuery.isRefetching || friendsQuery.isRefetching) && !isLoading;

  const refetchAll = () => {
    cheersQuery.refetch();
    friendsQuery.refetch();
  };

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
        onRefresh={refetchAll}
      />
    ) : (
      <EmptyState
        image={EmptyCheersImage}
        title='아직 함께하는 친구가 없어요'
        description='친구를 초대하면 응원을 주고받을 수 있어요'
        action={{ label: '친구 초대하기', onPress: onPressInvite }}
        refreshing={isRefreshing}
        onRefresh={refetchAll}
      />
    );
  }

  return (
    <RefreshableList refreshing={isRefreshing} onRefresh={refetchAll}>
      <View style={styles.list}>
        {cheers.map((cheer) => (
          <CheerCard key={cheer.cheerId} cheer={cheer} />
        ))}
      </View>
    </RefreshableList>
  );
}

const styles = StyleSheet.create({
  list: {
    rowGap: 12,
  },
});
