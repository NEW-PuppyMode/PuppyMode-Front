import type { ScrollControl } from '@/components/page/friends/HighlightFlash';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  type ImageSourcePropType,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// 친구 화면의 두 탭(친구 목록·받은 응원)이 같이 쓰는 로딩·에러·빈 화면

/**
 * 새로고침 원은 손으로 당겼을 때만 보여준다.
 * 탭에 들어올 때·읽음 처리 뒤 등 자동으로 다시 받아올 때도 원이 켜지면
 * 순간 나타났다 사라져 깜빡여 보이므로, 자동 재요청은 화면에 표시하지 않는다.
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };
  return { refreshing, onRefresh };
}

export function LoadingView() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color='#0FD380' />
    </View>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text style={styles.description}>{message}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryLabel}>다시 시도</Text>
      </TouchableOpacity>
    </View>
  );
}

interface EmptyStateProps {
  /** 위쪽 일러스트(100×100). icon을 주면 쓰지 않는다. */
  image?: ImageSourcePropType;
  /** 일러스트 대신 쓸 작은 아이콘 (예: 차단 관리의 36px 아이콘). 글자와 간격이 12로 좁아진다. */
  icon?: ReactNode;
  title: string;
  description: string;
  /** 있으면 아래에 초록 버튼을 띄운다 (예: 친구 초대하기) */
  action?: { label: string; onPress?: () => void };
  refreshing: boolean;
  onRefresh: () => void;
}

/** 일러스트(또는 아이콘) + 제목 + 설명 (+ 버튼). 아래로 당겨 새로고침할 수 있다. */
export function EmptyState({
  image,
  icon,
  title,
  description,
  action,
  refreshing,
  onRefresh,
}: EmptyStateProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[styles.center, { paddingBottom: bottom + 60 }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {icon ?? (image && <Image source={image} style={styles.image} />)}
      <View style={[styles.texts, !!icon && styles.textsUnderIcon]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      {action && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={action.onPress}
          activeOpacity={0.8}
        >
          <Text style={styles.actionLabel}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

/** 목록 화면용 ScrollView. 아래로 당겨 새로고침 + 하단 안전 영역 여백. */
export function RefreshableList({
  refreshing,
  onRefresh,
  scrollControl,
  children,
}: {
  refreshing: boolean;
  onRefresh: () => void;
  /** 푸시로 들어온 항목까지 스크롤할 때 쓴다. (HighlightFlash.tsx의 useScrollIntoView) */
  scrollControl?: ScrollControl;
  children: ReactNode;
}) {
  // 화면이 아래쪽 안전 영역을 비워두지 않으므로(edges에 bottom 없음), 마지막 항목이
  // 내비게이션 바에 가리지 않게 목록 끝에 그만큼 여백을 더한다. (설정 화면과 같은 방식)
  const { bottom } = useSafeAreaInsets();
  // 스크롤 속도를 정하려고 Reanimated ScrollView를 쓴다. 감싼 View는 보이는 영역을 재는 용도.
  return (
    <View ref={scrollControl?.viewportRef} style={styles.viewport}>
      <Reanimated.ScrollView
        ref={scrollControl?.scrollRef}
        onContentSizeChange={scrollControl?.onContentSizeChange}
        contentContainerStyle={[styles.list, { paddingBottom: bottom + 40 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {children}
      </Reanimated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ScrollView 기본값(flexGrow·flexShrink 1)과 같게 해서 감싸기 전과 크기가 같다.
  viewport: {
    flexGrow: 1,
    flexShrink: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 28,
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 60,
  },
  image: {
    width: 100,
    height: 100,
  },
  texts: {
    alignItems: 'center',
    rowGap: 8,
    marginTop: 20,
  },
  textsUnderIcon: {
    marginTop: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.54,
    color: '#555555',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#777777',
    textAlign: 'center',
  },
  actionButton: {
    marginTop: 20,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#0FD380',
  },
  actionLabel: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  retryButton: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  retryLabel: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: '#555555',
  },
});
