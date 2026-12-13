/* eslint-disable @typescript-eslint/no-require-imports */
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Image,
  type ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  type SharedValue,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

/**
 * 튜토리얼 팝업 (Figma: 튜토리얼 팝업 1/4 ~ 4/4).
 * 기존 회원 업데이트 소식(Figma: 업데이트 소식 1/3 ~ 3/3)도 pages·chipLabel·imageHeight만
 * 바꿔서 같이 쓴다. (components/page/terms/updateNewsPages.ts)
 *
 * 제목·이미지·설명만 좌우로 넘어가고, 칩·인디케이터·버튼은 카드에 고정한다.
 * 이미지는 디자이너가 뽑은 배경 PNG(888x780, 3x)이고, 그 위의 움직이는 요소
 * (강아지·탭 효과·진화 연출)는 renderImageOverlay로 페이지마다 얹는다.
 */

// 카드는 화면 좌우에 28씩 여백을 두고 늘어난다. (Figma 393 폭 기준 카드 336 + 여백 28·29)
const SCREEN_MARGIN_X = 20;
const CARD_PADDING_X = 20;
// 이미지 원본 비율 (Figma 296 x 260). 폭이 바뀌어도 비율을 지킨다.
// 업데이트 소식처럼 높이가 다른 이미지는 imageHeight로 바꾼다.
const DESIGN_IMAGE_WIDTH = 296;
const DESIGN_IMAGE_HEIGHT = 260;
const IMAGE_RADIUS = 14;

// 인디케이터: 현재 페이지는 막대(20), 나머지는 점(6). 스와이프 위치를 따라 폭·색이 바뀐다.
const DOT_SIZE = 6;
const DOT_ACTIVE_WIDTH = 20;
const DOT_COLOR = '#CBF1D3'; // green-200
const DOT_ACTIVE_COLOR = '#0FD380'; // green-500

export type TutorialPage = {
  // 두 줄 제목. 강조(초록) 구간만 따로 둔다.
  title: { text: string; accent?: boolean }[][];
  description: string;
  image: ImageSourcePropType;
};

const TUTORIAL_PAGES: TutorialPage[] = [
  {
    title: [
      [{ text: '매일 술 마셨는지' }],
      [{ text: '기록', accent: true }, { text: '해요!' }],
    ],
    description: '어제·오늘 버튼을 눌러\n음주 기록을 시작해보세요',
    image: require('@/assets/images/tutorial/tutorial_1.png'),
  },
  {
    title: [
      [{ text: '강아지를 누르면' }],
      [{ text: '한마디', accent: true }, { text: '를 해줘요' }],
    ],
    description: '내 음주 기록을 보고\n강아지가 한마디를 건네요',
    image: require('@/assets/images/tutorial/tutorial_2.png'),
  },
  {
    title: [
      [{ text: '기록할수록' }],
      [{ text: '강아지가 자라요', accent: true }],
    ],
    description: '기록하면 경험치가 올라가요\n강아지를 성장시켜 보세요',
    image: require('@/assets/images/tutorial/tutorial_3.png'),
  },
  {
    title: [
      [{ text: '캘린더와 리포트로' }],
      [{ text: '한 달', accent: true }, { text: '을 돌아봐요' }],
    ],
    description: '빨강은 음주, 초록은 금주예요\n목표 달성률도 확인해 보세요',
    image: require('@/assets/images/tutorial/tutorial_4.png'),
  },
];

interface Props {
  /** 넘겨 볼 페이지들. 기본은 튜토리얼 4장. (업데이트 소식은 updateNewsPages) */
  pages?: TutorialPage[];
  /** 상단 칩 문구. 기본 '이렇게 써요' */
  chipLabel?: string;
  /** Figma 이미지 높이 (폭 296 기준). 기본 260 */
  imageHeight?: number;
  page: number;
  onPageChange: (page: number) => void;
  onFinish: () => void;
  /**
   * 이미지 위에 얹을 움직이는 요소. isActive는 지금 보이는 페이지인지,
   * scale은 Figma 이미지(296 폭) 대비 실제 배율 (Figma 좌표에 곱해서 쓴다).
   */
  renderImageOverlay?: (
    page: number,
    isActive: boolean,
    scale: number,
  ) => ReactNode;
}

export function TutorialPopup({
  pages = TUTORIAL_PAGES,
  chipLabel = '이렇게 써요',
  imageHeight = DESIGN_IMAGE_HEIGHT,
  page,
  onPageChange,
  onFinish,
  renderImageOverlay,
}: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = screenWidth - SCREEN_MARGIN_X * 2;
  const pageWidth = cardWidth - CARD_PADDING_X * 2;
  const imageScale = pageWidth / DESIGN_IMAGE_WIDTH;
  const imageSize = {
    width: pageWidth,
    height: Math.round(imageHeight * imageScale),
  };

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  // 페이저의 가로 스크롤 위치. 인디케이터가 손가락을 따라 움직이는 데 쓴다.
  const scrollX = useSharedValue(0);
  // 마지막 페이지에서 시작하기를 연타해도 한 번만 끝낸다.
  const finishingRef = useRef(false);
  const [finishing, setFinishing] = useState(false);

  const isLast = page === pages.length - 1;

  const handleSettled = useCallback(
    (offsetX: number) => {
      const next = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(pages.length - 1, next));
      if (clamped !== page) onPageChange(clamped);
    },
    [page, pageWidth, pages.length, onPageChange],
  );

  // 페이지가 밖에서 바뀌면(다음 버튼, 뒤로가기) 스크롤을 맞춘다.
  // 스와이프로 바뀐 경우는 이미 그 위치라 건너뛴다.
  useEffect(() => {
    const target = page * pageWidth;
    if (Math.abs(scrollX.value - target) < 1) return;
    scrollRef.current?.scrollTo({ x: target, animated: true });
  }, [page, pageWidth, scrollRef, scrollX]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
    onMomentumEnd: (e) => {
      runOnJS(handleSettled)(e.contentOffset.x);
    },
  });

  const handlePress = useCallback(() => {
    if (isLast) {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setFinishing(true);
      onFinish();
      return;
    }
    // 스크롤은 page를 따라가는 effect가 맞춘다.
    onPageChange(page + 1);
  }, [isLast, page, onFinish, onPageChange]);

  return (
    <View style={[styles.card, { width: cardWidth }]}>
      <View style={styles.chip}>
        <Text style={styles.chipText}>{chipLabel}</Text>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode='never'
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        style={[styles.pager, { width: pageWidth }]}
      >
        {pages.map((item, index) => (
          <View key={index} style={[styles.page, { width: pageWidth }]}>
            <Text style={styles.title}>
              {item.title.map((line, lineIndex) => (
                <Text key={lineIndex}>
                  {lineIndex > 0 && '\n'}
                  {line.map((part, partIndex) => (
                    <Text
                      key={partIndex}
                      style={part.accent ? styles.titleAccent : undefined}
                    >
                      {part.text}
                    </Text>
                  ))}
                </Text>
              ))}
            </Text>

            <View style={[styles.imageBox, imageSize]}>
              <Image source={item.image} style={imageSize} />
              {renderImageOverlay?.(index, index === page, imageScale)}
            </View>

            <Text style={styles.description}>{item.description}</Text>
          </View>
        ))}
      </Animated.ScrollView>

      <View style={styles.indicator}>
        {pages.map((_, index) => (
          <IndicatorDot
            key={index}
            index={index}
            scrollX={scrollX}
            pageWidth={pageWidth}
          />
        ))}
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handlePress}
        disabled={finishing}
        activeOpacity={0.75}
      >
        <Text style={styles.buttonText}>{isLast ? '시작하기' : '다음'}</Text>
      </TouchableOpacity>
    </View>
  );
}

function IndicatorDot({
  index,
  scrollX,
  pageWidth,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    // 이 점의 페이지에 얼마나 가까운지 (1 = 정확히 이 페이지, 0 = 한 페이지 이상 떨어짐)
    const position = scrollX.value / pageWidth;
    const progress = interpolate(
      Math.abs(position - index),
      [0, 1],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return {
      width: DOT_SIZE + (DOT_ACTIVE_WIDTH - DOT_SIZE) * progress,
      backgroundColor: interpolateColor(
        progress,
        [0, 1],
        [DOT_COLOR, DOT_ACTIVE_COLOR],
      ),
    };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

const styles = StyleSheet.create({
  card: {
    paddingTop: 28,
    paddingBottom: 20,
    paddingHorizontal: CARD_PADDING_X,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 100,
    backgroundColor: '#E4FAE8', // green-100
  },
  chipText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#0FD380', // green-500
  },
  pager: {
    flexGrow: 0,
    marginTop: 16,
  },
  page: {
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: '#282828', // grayscale-950
    textAlign: 'center',
  },
  titleAccent: {
    color: '#0FD380',
  },
  imageBox: {
    marginTop: 16,
    borderRadius: IMAGE_RADIUS,
    overflow: 'hidden',
  },
  description: {
    marginTop: 16,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#555555', // grayscale-700
    textAlign: 'center',
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 4,
  },
  dot: {
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  button: {
    alignSelf: 'stretch',
    height: 48,
    marginTop: 16,
    borderRadius: 5,
    backgroundColor: '#0FD380',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#F2FFF4', // green-050
  },
});
