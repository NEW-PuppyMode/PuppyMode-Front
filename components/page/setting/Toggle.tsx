import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';

interface Props {
  value: boolean;
  /**
   * 없으면 보여주기만 하고 눌리지 않는다.
   * 알림 설정처럼 줄 전체가 눌리는 곳에서는 줄이 값을 바꾸고 토글은 모양만 그린다.
   */
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  /** 스크린 리더가 읽을 이름 (예: '친구 알림') */
  accessibilityLabel?: string;
}

// 디자인 값: 48×24 트랙, 20 원, 안쪽 여백 2
const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 24;
const KNOB_SIZE = 20;
const PADDING = (TRACK_HEIGHT - KNOB_SIZE) / 2;
const KNOB_TRAVEL = TRACK_WIDTH - KNOB_SIZE - PADDING * 2;

const ON_COLOR = '#0FD380';
// 디자인에 꺼진 모양이 없어 기존 설정 스위치의 꺼진 색을 쓴다.
const OFF_COLOR = '#E0E0E0';

const DURATION_MS = 200;

/**
 * 설정 화면용 켜고 끄는 스위치.
 * 기기 기본 Switch는 OS마다 모양이 달라 디자인(초록 48×24)과 맞지 않아 직접 그린다.
 * 값이 바뀌면 원이 옆으로 미끄러지고 배경색이 함께 바뀐다.
 */
export function Toggle({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: Props) {
  // 0: 꺼짐, 1: 켜짐. 처음에는 애니메이션 없이 현재 값에서 시작한다.
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: DURATION_MS,
      easing: Easing.out(Easing.cubic),
      // 배경색은 네이티브 드라이버로 움직일 수 없어 위치와 함께 JS에서 움직인다.
      useNativeDriver: false,
    }).start();
  }, [value, progress]);

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [OFF_COLOR, ON_COLOR],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, KNOB_TRAVEL],
  });

  const track = (
    <Animated.View
      style={[styles.track, { backgroundColor }, disabled && styles.disabled]}
    >
      <Animated.View style={[styles.knob, { transform: [{ translateX }] }]} />
    </Animated.View>
  );

  if (!onValueChange) return track;

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole='switch'
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
    >
      {track}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    padding: PADDING,
  },
  knob: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: '#FFFFFF',
  },
  disabled: {
    opacity: 0.4,
  },
});
