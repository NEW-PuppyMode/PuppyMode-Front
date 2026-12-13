import { EvolvingPuppy } from '@/components/page/home/EvolvingPuppy';
import { LevelUpBadge } from '@/components/page/home/LevelUpBadge';
import {
  CLICK_EFFECT_PRESS,
  CLICK_EFFECT_RELEASE,
  getClickEffectFrame,
} from '@/components/page/home/PressablePuppy';
import { HomeStatusCard } from '@/components/page/home/TopBar';
import type { LevelUpEvent } from '@/hooks/home/useLevelUpDetector';
import { getPuppyGifSource } from '@/utils/dogMapper';
import { Image as Gif } from 'expo-image';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/**
 * 튜토리얼 팝업 이미지 위에 얹는 움직이는 요소.
 * 크기·위치는 Figma Image/소개(296 x 260) 기준 값에 scale을 곱해 쓴다.
 *
 * 강아지는 가로 가운데에 고정이고, size(크기)와 top(이미지 위쪽에서부터의 거리)만 조정한다.
 */

// 1번: 기본 강아지 (Figma Click 216.2, top -8 → 버튼 패널에 닿지 않게 줄임)
const PAGE1_PUPPY = { size: 190, top: 10 };
// 2번: 탭 효과 반복 강아지 (Figma Click 199, top 84)
const PAGE2_PUPPY = { size: 184, top: 92 };
// 3번: 진화하는 강아지. Figma는 정지 이미지(156 x 175, top 113)라 gif 여백을 감안해 잡은 값.
const PAGE3_PUPPY = { size: 240, top: 80 };

interface Props {
  page: number;
  isActive: boolean;
  scale: number;
  breedName: string;
  level: number;
  puppyName: string;
}

export function TutorialImageOverlay({
  page,
  isActive,
  scale,
  breedName,
  level,
  puppyName,
}: Props) {
  if (page === 0) {
    const size = PAGE1_PUPPY.size * scale;
    return (
      <View
        pointerEvents='none'
        style={[styles.centerRow, { top: PAGE1_PUPPY.top * scale }]}
      >
        <Gif
          source={getPuppyGifSource(breedName, level, 'normal')}
          style={{ width: size, height: size }}
          contentFit='contain'
          autoplay
        />
      </View>
    );
  }

  if (page === 1) {
    return (
      <View
        pointerEvents='none'
        style={[styles.centerRow, { top: PAGE2_PUPPY.top * scale }]}
      >
        <TapLoopPuppy
          breedName={breedName}
          level={level}
          size={PAGE2_PUPPY.size * scale}
          isActive={isActive}
        />
      </View>
    );
  }

  if (page === 2) {
    return (
      <EvolveLoop
        breedName={breedName}
        puppyName={puppyName}
        scale={scale}
        isActive={isActive}
      />
    );
  }

  return null;
}

// ===== 2번: 탭 효과 반복 =====
// 홈에서 강아지를 눌렀을 때(PressablePuppy)와 같은 연출을 손가락 없이 되풀이한다.
//   쉬기 → 눌림(살짝 작아짐 + 효과선 Click1) → 뗌(튕기듯 복귀 + Click2 잠깐) → 쉬기 …
// 한 바퀴(CYCLE_MS) 안에서 세 값의 구간 길이를 맞춰야 반복해도 어긋나지 않는다.
const IDLE_MS = 800; // 누르기 전 쉬는 시간
const PRESS_IN_MS = 80; // 눌려서 작아지는 시간 (홈과 동일)
const PRESS_HOLD_MS = 150; // 누르고 있는 시간
const RELEASE_MS = 200; // 원래 크기로 튕겨 돌아오는 시간
const RELEASE_HOLD_MS = 150; // Click2 유지 (홈과 동일)
const RELEASE_FADE_MS = 80; // Click2 페이드아웃 (홈과 동일)
const CYCLE_MS = 1600;
const PRESSED_SCALE = 0.96; // 홈과 동일

const RELEASE_AT = IDLE_MS + PRESS_IN_MS + PRESS_HOLD_MS; // 손을 떼는 시점

function TapLoopPuppy({
  breedName,
  level,
  size,
  isActive,
}: {
  breedName: string;
  level: number;
  size: number;
  isActive: boolean;
}) {
  const puppyScale = useSharedValue(1);
  const pressOpacity = useSharedValue(0);
  const releaseOpacity = useSharedValue(0);

  useEffect(() => {
    // 보이지 않는 페이지에서는 멈추고, 다시 보일 때 처음부터 시작한다.
    if (!isActive) {
      cancelAnimation(puppyScale);
      cancelAnimation(pressOpacity);
      cancelAnimation(releaseOpacity);
      puppyScale.value = 1;
      pressOpacity.value = 0;
      releaseOpacity.value = 0;
      return;
    }

    const instant = { duration: 0 };

    puppyScale.value = withRepeat(
      withSequence(
        withDelay(
          IDLE_MS,
          withTiming(PRESSED_SCALE, {
            duration: PRESS_IN_MS,
            easing: Easing.out(Easing.quad),
          }),
        ),
        withDelay(
          PRESS_HOLD_MS,
          withTiming(1, {
            duration: RELEASE_MS,
            easing: Easing.out(Easing.back(3)),
          }),
        ),
        withDelay(CYCLE_MS - RELEASE_AT - RELEASE_MS, withTiming(1, instant)),
      ),
      -1,
    );

    pressOpacity.value = withRepeat(
      withSequence(
        withDelay(IDLE_MS, withTiming(1, instant)),
        withDelay(PRESS_IN_MS + PRESS_HOLD_MS, withTiming(0, instant)),
        withDelay(CYCLE_MS - RELEASE_AT, withTiming(0, instant)),
      ),
      -1,
    );

    releaseOpacity.value = withRepeat(
      withSequence(
        withDelay(RELEASE_AT, withTiming(1, instant)),
        withDelay(
          RELEASE_HOLD_MS,
          withTiming(0, { duration: RELEASE_FADE_MS }),
        ),
        withDelay(
          CYCLE_MS - RELEASE_AT - RELEASE_HOLD_MS - RELEASE_FADE_MS,
          withTiming(0, instant),
        ),
      ),
      -1,
    );
  }, [isActive, puppyScale, pressOpacity, releaseOpacity]);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: puppyScale.value }],
  }));
  const pressStyle = useAnimatedStyle(() => ({
    opacity: pressOpacity.value,
  }));
  const releaseStyle = useAnimatedStyle(() => ({
    opacity: releaseOpacity.value,
  }));

  const { width, height, top, left } = getClickEffectFrame(
    breedName,
    level,
    size,
  );
  const effectSize = { width, height };

  // 효과선은 축소 바깥에 두어 강아지만 눌리는 느낌을 준다. (PressablePuppy와 동일)
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={scaleStyle}>
        <Gif
          source={getPuppyGifSource(breedName, level, 'normal')}
          style={{ width: size, height: size }}
          contentFit='contain'
          autoplay
        />
      </Animated.View>

      <Animated.View
        style={[styles.absolute, effectSize, { top, left }, pressStyle]}
      >
        <Image source={CLICK_EFFECT_PRESS} style={effectSize} />
      </Animated.View>
      <Animated.View
        style={[styles.absolute, effectSize, { top, left }, releaseStyle]}
      >
        <Image source={CLICK_EFFECT_RELEASE} style={effectSize} />
      </Animated.View>
    </View>
  );
}

// ===== 3번: 레벨업·진화 반복 =====
// 홈에서 레벨 10에 도달할 때(useLevelUpDetector → 카드·강아지·배지)와 같은 연출을 되풀이한다.
//   Lv9 60% 잠깐 보여줌 → 레벨업(게이지 100% → Lv10 20%, LEVEL UP 배지, 강아지 진화)
//   → 잠깐 유지 → 페이드아웃 → Lv9로 되돌려 페이드인 → 반복
// 레벨이 내려가는 변화는 EvolvingPuppy가 외형을 되돌리지 않으므로, 매 바퀴 새로 마운트한다.
// useLevelUpDetector는 쓰지 않는다. 실제 레벨업이 아니라서 puppy_level_up 이벤트를 남기면 안 된다.
const DEMO_FROM = { level: 9, percent: 60 };
const DEMO_TO = { level: 10, percent: 20 };
const DEMO_EVENT: LevelUpEvent = {
  id: 1, // 매 바퀴 새로 마운트하므로 고정값이면 된다.
  fromLevel: DEMO_FROM.level,
  toLevel: DEMO_TO.level,
  didEvolve: true,
};
const BEFORE_LEVEL_UP_MS = 900; // Lv9 상태를 보여주는 시간
const AFTER_LEVEL_UP_MS = 2600; // 게이지(1.4초)·배지(1.7초)·진화가 끝나고 잠깐 머무는 시간까지
const RESET_FADE_MS = 300;

// 카드: 홈 상단 카드(360 x 60)를 Figma대로 0.78배 (280.8 x 46.8), 위치 (8, 11)
const CARD_WIDTH = 360;
const CARD_SCALE = 0.78;
const CARD_POSITION = { left: 8, top: 11 };
// LEVEL UP 배지: 홈 배지(98)를 같은 0.78배, 세로 위치는 Figma LevelUpBurst 중심(65 + 42/2)에 맞춤
const BADGE_WIDTH = 98 * CARD_SCALE;
const BADGE_CENTER_Y = 92;

function EvolveLoop({
  breedName,
  puppyName,
  scale,
  isActive,
}: {
  breedName: string;
  puppyName: string;
  scale: number;
  isActive: boolean;
}) {
  // cycle: 한 바퀴가 끝날 때마다 +1 (다음 바퀴 예약). resetKey: 페이지를 벗어날 때 처음 상태로.
  const [cycle, setCycle] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [leveledUp, setLeveledUp] = useState(false);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!isActive) {
      cancelAnimation(opacity);
      opacity.value = 1;
      setLeveledUp(false);
      setResetKey((key) => key + 1);
      return;
    }

    const timers = [
      setTimeout(() => setLeveledUp(true), BEFORE_LEVEL_UP_MS),
      setTimeout(() => {
        opacity.value = withTiming(0, { duration: RESET_FADE_MS });
      }, BEFORE_LEVEL_UP_MS + AFTER_LEVEL_UP_MS),
      setTimeout(
        () => {
          setLeveledUp(false);
          setCycle((value) => value + 1);
          opacity.value = withTiming(1, { duration: RESET_FADE_MS });
        },
        BEFORE_LEVEL_UP_MS + AFTER_LEVEL_UP_MS + RESET_FADE_MS,
      ),
    ];
    return () => timers.forEach(clearTimeout);
  }, [isActive, cycle, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const state = leveledUp ? DEMO_TO : DEMO_FROM;
  const event = leveledUp ? DEMO_EVENT : null;
  const puppySize = PAGE3_PUPPY.size * scale;
  const badgeWidth = BADGE_WIDTH * scale;
  const badgeHeight = (badgeWidth * 35) / 87; // 배지 SVG 원본 비율

  return (
    <Animated.View
      key={`${cycle}-${resetKey}`}
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, fadeStyle]}
    >
      {/* 강아지 (진화 시 페이드 교체 + 뒤에서 반짝이) */}
      <View style={[styles.centerRow, { top: PAGE3_PUPPY.top * scale }]}>
        <EvolvingPuppy
          breedName={breedName}
          level={state.level}
          reaction='normal'
          evolveEvent={event}
          size={puppySize}
        />
      </View>

      {/* 상단 카드: 원래 크기로 그린 뒤 왼쪽 위 기준으로 축소 */}
      <View
        style={[
          styles.card,
          {
            left: CARD_POSITION.left * scale,
            top: CARD_POSITION.top * scale,
            transform: [{ scale: CARD_SCALE * scale }],
          },
        ]}
      >
        <HomeStatusCard
          level={state.level}
          puppyName={puppyName}
          percent={state.percent}
          levelUpEvent={event}
          hasFriendBadge
          style={styles.cardSurface}
        />
      </View>

      <LevelUpBadge
        trigger={event?.id ?? 0}
        width={badgeWidth}
        style={{ paddingTop: BADGE_CENTER_Y * scale - badgeHeight / 2 }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  card: {
    position: 'absolute',
    width: CARD_WIDTH,
    transformOrigin: 'top left',
  },
  // Figma 튜토리얼 카드: 흰 배경 + 초록 그림자 (0 4 8 #0FD38033)
  cardSurface: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 4px 8px 0px rgba(15, 211, 128, 0.2)',
  },
  // 이미지 폭 전체를 차지하는 줄. 안의 강아지를 가로 가운데에 둔다.
  centerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
