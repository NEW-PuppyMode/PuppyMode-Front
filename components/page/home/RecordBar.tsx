import CalendarTodayIcon from '@/assets/icons/home/ic_calendar_t.svg';
import CalendarYesterdayIcon from '@/assets/icons/home/ic_calendar_y.svg';
import { IconButton } from '@/components/page/home/IconButton';
import { StyleSheet, View } from 'react-native';

export type RecordType = 'yesterday' | 'today';

type RecordBarProps = {
  /** 선택된 기록 날짜. 선택된 버튼은 초록 테두리로 표시된다. */
  selected?: RecordType | null;
  yesterdayDisabled?: boolean;
  todayDisabled?: boolean;
  onPress?: (type: RecordType) => void;
};

/**
 * 홈 하단바: 어제/오늘 음주 기록 버튼.
 * 홈(app/home.tsx)과 튜토리얼·약관 재동의 배경(HomeBackdrop)이 같이 쓴다.
 */
export function RecordBar({
  selected = null,
  yesterdayDisabled = false,
  todayDisabled = false,
  onPress,
}: RecordBarProps) {
  return (
    <View style={styles.bar}>
      <IconButton
        icon={<CalendarYesterdayIcon width={20} height={20} />}
        text={yesterdayDisabled ? '어제 거 기록 완료!' : '어제 거 기록할래!'}
        variant={selected === 'yesterday' ? 'primary' : 'ghost'}
        onPress={onPress ? () => onPress('yesterday') : undefined}
        disabled={yesterdayDisabled}
      />
      <IconButton
        icon={<CalendarTodayIcon width={20} height={20} />}
        text={todayDisabled ? '오늘 거 기록 완료!' : '오늘 거 기록할래!'}
        variant={selected === 'today' ? 'primary' : 'ghost'}
        onPress={onPress ? () => onPress('today') : undefined}
        disabled={todayDisabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 12,
    columnGap: 8,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    // TopBar와 같은 이유로 elevation 대신 boxShadow를 쓴다. (반투명 배경 안으로 비치지 않음)
    boxShadow: '0px 0px 10px 0px rgba(147, 108, 73, 0.2)',
  },
});
