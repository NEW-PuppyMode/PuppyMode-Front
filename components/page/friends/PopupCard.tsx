import type { ReactNode } from 'react';
import {
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

interface Props {
  children: ReactNode;
  /** 팝업마다 다른 위 여백·간격 등을 덮어쓴다. */
  style?: StyleProp<ViewStyle>;
}

/**
 * 소셜 팝업의 흰 카드 틀 (폭 336, 모서리 10, 좌우·아래 여백 15).
 * 기본 위 여백과 항목 간격은 25이고, 다른 팝업은 style로 바꾼다.
 */
export function PopupCard({ children, style }: Props) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    width: 336,
    maxWidth: '90%',
    rowGap: 25,
    paddingTop: 25,
    paddingBottom: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
});
