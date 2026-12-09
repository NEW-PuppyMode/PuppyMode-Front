import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { LevelUpEvent } from '@/hooks/home/useLevelUpDetector';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/**
 * 레벨 뱃지 + 강아지 이름 + 경험치 게이지. (상단 카드 왼쪽 영역)
 *
 * progress / displayLevel 등 상태가 전부 이 영역만을 위한 것이라 TopBar에서 분리했다.
 * 배경·여백은 감싸는 카드(HomeStatusCard)가 가지고, 이 컴포넌트는 내용만 그린다.
 */

interface Props {
  level: number;
  puppyName: string;
  percent: number;
  levelUpEvent?: LevelUpEvent | null;
  /**
   * 바깥 클래스(크기·여백·배경). 미지정 시 홈 상단 카드 안에 들어가는 모양(배경·여백 없음).
   * 경험치 획득 화면(ExpGainCard)처럼 다른 곳에서 쓸 때 여백·배경을 준다.
   */
  className?: string;
}

// 홈에서는 배경·여백을 감싸는 카드(HomeStatusCard)가 가지므로 기본은 비워 둔다.
const DEFAULT_CLASS_NAME = 'flex-1 bg-transparent';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

// 일반(레벨업 아님) percent 변화 시 부드럽게 따라가는 시간
const SMOOTH_MS = 500;
// 레벨업 연출: 현재→100% 채움 / 0%→새 percent 채움
const FILL_UP_MS = 600;
const FILL_NEW_MS = 800;

export function ProgressCard({
  level,
  puppyName,
  percent,
  levelUpEvent,
  className = DEFAULT_CLASS_NAME,
}: Props) {
  // 바 채움 정도(0~100). 퍼센트 숫자 텍스트도 이 값을 따라간다.
  const progress = useSharedValue(percent);
  // 레벨 숫자는 바가 100%에 닿는 순간 갱신되어야 하므로 별도 상태로 관리
  const [displayLevel, setDisplayLevel] = useState(level);
  // 레벨업 연출 진행 중에는 일반 percent 동기화가 개입하지 않도록 가드
  const animatingRef = useRef(false);
  const lastEventIdRef = useRef(0);

  // 레벨업 연출: 현재값 → 100% → (레벨 갱신·0으로 리셋) → 새 percent
  useEffect(() => {
    if (!levelUpEvent || levelUpEvent.id === lastEventIdRef.current) return;
    lastEventIdRef.current = levelUpEvent.id;
    animatingRef.current = true;

    const toLevel = levelUpEvent.toLevel;
    const newPercent = percent;

    progress.value = withSequence(
      withTiming(
        100,
        { duration: FILL_UP_MS, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(setDisplayLevel)(toLevel);
        },
      ),
      withTiming(0, { duration: 0 }),
      withTiming(
        newPercent,
        { duration: FILL_NEW_MS, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(setAnimatingDone)();
        },
      ),
    );

    function setAnimatingDone() {
      animatingRef.current = false;
    }
  }, [levelUpEvent, percent, progress]);

  // 일반 동기화: 레벨업 연출 중이 아니면 레벨/퍼센트를 부드럽게 반영
  useEffect(() => {
    if (animatingRef.current) return;
    setDisplayLevel(level);
    progress.value = withTiming(percent, {
      duration: SMOOTH_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [level, percent, progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  const percentProps = useAnimatedProps(() => {
    // reanimated의 TextInput text 애니메이션은 공식적으로 캐스팅이 필요한 패턴
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { text: `${Math.round(progress.value)}%` } as any;
  });

  return (
    <ThemedView className={className} style={{ rowGap: 10 }}>
      <ThemedView className='flex-row items-center bg-transparent'>
        <ThemedView
          className='bg-green-500 px-2 rounded-full'
          style={{ flexShrink: 0 }}
        >
          <ThemedText style={styles.levelText}>Level {displayLevel}</ThemedText>
        </ThemedView>
        <ThemedText
          style={styles.nameText}
          numberOfLines={1}
          ellipsizeMode='tail'
          className='flex-1 ml-2'
        >
          {puppyName}
        </ThemedText>
        <AnimatedTextInput
          editable={false}
          pointerEvents='none'
          underlineColorAndroid='transparent'
          defaultValue={`${Math.round(percent)}%`}
          animatedProps={percentProps}
          style={styles.percentText}
        />
      </ThemedView>
      <ThemedView
        className='bg-green-100 h-2 overflow-hidden'
        style={{ borderRadius: 4 }}
      >
        <Animated.View
          className='bg-green-500 h-2'
          style={[{ borderRadius: 4 }, barStyle]}
        />
      </ThemedView>
    </ThemedView>
  );
}

// 디자인 타이포: Bold/8 · Bold/12 · Black/12 (줄 높이 17.6)
const styles = StyleSheet.create({
  levelText: {
    color: '#FFFFFF',
    fontSize: 8,
    lineHeight: 17.6,
    fontWeight: '700',
  },
  nameText: {
    color: '#868686',
    fontSize: 12,
    lineHeight: 17.6,
    fontWeight: '700',
  },
  percentText: {
    flexShrink: 0,
    paddingLeft: 8,
    paddingVertical: 0,
    paddingRight: 0,
    color: '#0FD380',
    fontSize: 12,
    lineHeight: 17.6,
    fontWeight: '900',
    textAlign: 'right',
  },
});
