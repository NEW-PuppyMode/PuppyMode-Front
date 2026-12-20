import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Reanimated, {
  Easing,
  scrollTo,
  useAnimatedRef,
  useDerivedValue,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type AnimatedRef,
} from 'react-native-reanimated';

// 푸시 알림으로 들어왔을 때 해당 항목을 잠깐 강조하는 효과 (따로 디자인은 없다)

/** 스크롤 없이 바로 보이는 항목은 화면이 자리 잡을 때까지 조금 기다렸다가 강조한다. */
const START_DELAY = 350;
/** 화면 밖 항목까지 스크롤하는 시간. 기본 스크롤보다 천천히 움직여 어디로 가는지 보이게 한다. */
const SCROLL_DURATION = 700;

interface Props {
  /** 값이 바뀌면(null 제외) 한 번 강조한다. 같은 항목도 새 푸시마다 다시 강조하도록 시각을 넣는다. */
  flashToken: number | null;
  /**
   * 강조하기 전에 이 항목의 View를 넘긴다. (화면 밖이면 스크롤하는 용도)
   * 스크롤이 끝나면 done(true), 스크롤할 필요가 없으면 done(false)를 불러야 강조가 시작된다.
   */
  onStart?: (view: View, done: (scrolled: boolean) => void) => void;
  /** 카드 모서리에 맞춘다. */
  borderRadius?: number;
  children: ReactNode;
}

/**
 * 카드 위에 옅은 초록 막을 잠깐 덮었다가 걷는다.
 * 카드 스타일은 건드리지 않고 위에 덮어서, 카드 컴포넌트마다 강조 상태를 넣지 않아도 된다.
 */
export function HighlightFlash({
  flashToken,
  onStart,
  borderRadius = 15,
  children,
}: Props) {
  const viewRef = useRef<View>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  useEffect(() => {
    if (flashToken == null) return;
    let cancelled = false;
    let animation: Animated.CompositeAnimation | null = null;
    opacity.setValue(0);

    const flash = (scrolled: boolean) => {
      if (cancelled) return;
      animation = Animated.sequence([
        // 스크롤했으면 도착하자마자, 아니면 화면이 자리 잡을 때까지 기다렸다가
        Animated.delay(scrolled ? 0 : START_DELAY),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]);
      animation.start();
    };

    // 방금 그린 목록의 위치가 잡힌 뒤에 잰다.
    const frame = requestAnimationFrame(() => {
      const view = viewRef.current;
      const start = onStartRef.current;
      if (view && start) start(view, flash);
      else flash(false);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      animation?.stop();
      opacity.setValue(0);
    };
  }, [flashToken, opacity]);

  return (
    <View ref={viewRef}>
      {children}
      <Animated.View
        pointerEvents='none'
        style={[styles.overlay, { borderRadius, opacity }]}
      />
    </View>
  );
}

/** RefreshableList에 넘겨 스크롤을 맡기는 값들 */
export type ScrollControl = {
  scrollRef: AnimatedRef<Reanimated.ScrollView>;
  /** 목록이 보이는 영역. 항목이 화면 안에 있는지 잴 때 쓴다. */
  viewportRef: RefObject<View | null>;
  onContentSizeChange: (width: number, height: number) => void;
};

/**
 * 화면 밖에 있는 항목이면 보이는 위치까지 천천히 스크롤한다. 이미 다 보이면 그대로 둔다.
 * 기본 scrollTo({ animated: true })는 속도를 정할 수 없어서 Reanimated로 직접 움직인다.
 */
export function useScrollIntoView() {
  const scrollRef = useAnimatedRef<Reanimated.ScrollView>();
  const viewportRef = useRef<View>(null);
  const contentHeight = useRef(0);
  const scrollOffset = useScrollOffset(scrollRef);
  const scrollY = useSharedValue(0);
  const isScrolling = useSharedValue(false);

  // scrollY가 움직이는 동안 매 프레임 UI 스레드에서 그 위치로 옮긴다.
  useDerivedValue(() => {
    if (isScrolling.value) scrollTo(scrollRef, 0, scrollY.value, false);
  });

  const onContentSizeChange = (_width: number, height: number) => {
    contentHeight.current = height;
  };

  const scrollIntoView = (target: View, done: (scrolled: boolean) => void) => {
    const viewport = viewportRef.current;
    if (!viewport) return done(false);
    viewport.measureInWindow((_vx, viewTop, _vw, viewHeight) => {
      target.measureInWindow((_x, y, _w, height) => {
        const top = y - viewTop;
        if (top >= 0 && top + height <= viewHeight) return done(false);
        // 항목이 맨 위에 딱 붙지 않게 여백을 둔다. 목록 끝을 넘어가지 않게 맞춘다.
        const maxY = Math.max(0, contentHeight.current - viewHeight);
        const from = scrollOffset.value;
        const to = Math.min(maxY, Math.max(0, from + top - 80));
        scrollY.value = from;
        isScrolling.value = true;
        scrollY.value = withTiming(
          to,
          { duration: SCROLL_DURATION, easing: Easing.inOut(Easing.cubic) },
          () => {
            isScrolling.value = false;
          },
        );
        setTimeout(() => done(true), SCROLL_DURATION);
      });
    });
  };

  const scrollControl: ScrollControl = {
    scrollRef,
    viewportRef,
    onContentSizeChange,
  };
  return { scrollControl, scrollIntoView };
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 211, 128, 0.18)',
  },
});
