import CalendarIcon from '@/assets/icons/home/ic_calendar.svg';
import SettingIcon from '@/assets/icons/home/ic_cogwheel.svg';
import PeopleIcon from '@/assets/icons/home/ic_people.svg';
import PeopleBadgeIcon from '@/assets/icons/home/ic_people_badge.svg';
import { ProgressCard } from '@/components/page/home/ProgressCard';
import { ThemedView } from '@/components/ThemedView';
import { LevelUpEvent } from '@/hooks/home/useLevelUpDetector';
import { router } from 'expo-router';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  type ViewProps,
} from 'react-native';

interface CardProps {
  level: number;
  puppyName: string;
  percent: number;
  levelUpEvent?: LevelUpEvent | null;
  /** 받은 친구 요청이나 안 읽은 응원이 있으면 친구 아이콘에 빨간 점을 띄운다. */
  hasFriendBadge?: boolean;
  /** 카드의 위치. 튜토리얼이 카드를 스포트라이트로 띄우는 데 쓴다. 레이아웃엔 영향 없음. */
  onLayout?: ViewProps['onLayout'];
}

/**
 * 홈 상단 카드: 경험치(왼쪽) | 친구·캘린더·설정 아이콘(오른쪽).
 * 튜토리얼 5번 스텝이 이 카드를 그대로 복제해 띄우므로 TopBar와 따로 내보낸다.
 */
export function HomeStatusCard({
  level,
  puppyName,
  percent,
  levelUpEvent,
  hasFriendBadge = false,
  onLayout,
}: CardProps) {
  const FriendIcon = hasFriendBadge ? PeopleBadgeIcon : PeopleIcon;

  return (
    <View style={styles.card} onLayout={onLayout}>
      <ProgressCard
        level={level}
        puppyName={puppyName}
        percent={percent}
        levelUpEvent={levelUpEvent}
      />

      <View style={styles.divider} />

      <View style={styles.icons}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push('/friends')}
          accessibilityLabel={hasFriendBadge ? '친구, 새 소식 있음' : '친구'}
        >
          <FriendIcon width={32} height={32} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push('/calendar')}
          accessibilityLabel='캘린더'
        >
          <CalendarIcon width={24} height={24} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push('/setting')}
          accessibilityLabel='설정'
        >
          <SettingIcon width={24} height={24} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// w-full 필수: 홈의 SafeAreaView가 items-center라, 폭을 주지 않으면 카드가 내용물 폭으로
// 줄어들고 flex-1인 경험치 영역이 0이 되어 레벨 배지가 찌그러진다.
export function TopBar(props: CardProps) {
  return (
    <ThemedView className='w-full px-4 pt-6 bg-transparent'>
      <HomeStatusCard {...props} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    columnGap: 20,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    // 디자인 그림자를 그대로 쓴다. elevation은 반투명 배경 안으로 그림자가 비쳐
    // 카드 안에 박스가 하나 더 있는 것처럼 보여서 쓰지 않는다. (boxShadow는 바깥에만 그려짐)
    boxShadow: '0px 0px 10px 0px rgba(147, 108, 73, 0.1)',
  },
  // 높이를 고정하지 않고 카드 안쪽 높이를 채운다. (카드가 alignItems: center라 stretch로 덮어씀)
  divider: {
    width: 0.5,
    alignSelf: 'stretch',
    backgroundColor: '#CBF1D3',
  },
  icons: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    flexShrink: 0,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
