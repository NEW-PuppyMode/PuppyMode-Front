import {
  CLICK_EFFECT_PRESS,
  CLICK_EFFECT_RELEASE,
  getClickEffectFrame,
} from '@/components/page/home/PressablePuppy';
import { getPuppyGifSource } from '@/utils/dogMapper';
import { Image as Gif } from 'expo-image';
import { useEffect } from 'react';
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

interface Props {
  page: number;
  isActive: boolean;
  scale: number;
  breedName: string;
  level: number;
}

export function TutorialImageOverlay({
  page,
  isActive,
  scale,
  breedName,
  level,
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

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  // 이미지 폭 전체를 차지하는 줄. 안의 강아지를 가로 가운데에 둔다.
  centerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
