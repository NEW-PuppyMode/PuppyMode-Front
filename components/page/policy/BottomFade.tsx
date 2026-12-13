import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** 페이드 높이 (Figma Fade: 120) */
export const BOTTOM_FADE_HEIGHT = 120;

/**
 * 약관 전문 화면 아래쪽 흰색 페이드 (Figma Fade: 투명 → 60%부터 흰색).
 * 부모의 아래쪽에 깔리고, 터치는 막지 않는다.
 * 설정의 약관 화면(app/policy/[type].tsx)과 약관 전문 모달(PolicyModal)이 같이 쓴다.
 */
export function BottomFade() {
  return (
    <View pointerEvents='none' style={styles.fade}>
      <Svg width='100%' height='100%'>
        <Defs>
          <LinearGradient id='bottomFade' x1='0' y1='0' x2='0' y2='1'>
            <Stop offset='0' stopColor='#FFFFFF' stopOpacity='0' />
            <Stop offset='0.6' stopColor='#FFFFFF' stopOpacity='1' />
            <Stop offset='1' stopColor='#FFFFFF' stopOpacity='1' />
          </LinearGradient>
        </Defs>
        <Rect width='100%' height='100%' fill='url(#bottomFade)' />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: BOTTOM_FADE_HEIGHT,
  },
});
