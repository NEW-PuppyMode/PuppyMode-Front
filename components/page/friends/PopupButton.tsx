import { Children, type ReactNode } from 'react';
import {
  ActivityIndicator,
  type StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';

/**
 * - gray: 닫기·취소
 * - green / red: 주 버튼 (보내기, 차단하기 등)
 * - outline: 초록 테두리 (복사)
 */
type Variant = 'gray' | 'green' | 'red' | 'outline';

const VARIANT: Record<
  Variant,
  { background: string; disabledBackground: string; border: string; label: string }
> = {
  gray: {
    background: '#F1F1F1',
    disabledBackground: '#F1F1F1',
    border: 'transparent',
    label: '#868686',
  },
  green: {
    background: '#0FD380',
    disabledBackground: '#CBF1D3',
    border: 'transparent',
    label: '#F2FFF4',
  },
  red: {
    background: '#FE877C',
    disabledBackground: '#FFC7C7',
    border: 'transparent',
    label: '#F2FFF4',
  },
  outline: {
    background: 'transparent',
    disabledBackground: 'transparent',
    border: '#0FD380',
    label: '#0FD380',
  },
};

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  /** 꺼진 색으로 바뀌고 누를 수 없다. */
  disabled?: boolean;
  /** 글자 대신 로딩을 보여주고 누를 수 없다. 색은 그대로다. */
  loading?: boolean;
  /** 글자 왼쪽 아이콘 */
  icon?: ReactNode;
  /** 상태에 따른 색 덮어쓰기 등 (예: 복사됨) */
  style?: StyleProp<ViewStyle>;
}

/** 소셜 팝업 하단 버튼 (높이 48). 가로 폭은 부모를 꽉 채운다. */
export function PopupButton({
  label,
  onPress,
  variant = 'gray',
  disabled = false,
  loading = false,
  icon,
  style,
}: Props) {
  const colors = VARIANT[variant];
  const inactive = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: disabled
            ? colors.disabledBackground
            : colors.background,
          borderColor: colors.border,
        },
        style,
      ]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.7}
      accessibilityRole='button'
      accessibilityState={{ disabled: inactive }}
    >
      {loading ? (
        <ActivityIndicator color={colors.label} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, { color: colors.label }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

/** 버튼을 가로로 같은 폭으로 나눠 놓는다. (간격 10) */
export function PopupButtonRow({ children }: { children: ReactNode }) {
  return (
    <View style={styles.row}>
      {/* toArray: 조건부로 빠진(null) 버튼은 칸을 차지하지 않는다. */}
      {Children.toArray(children).map((child, index) => (
        <View key={index} style={styles.cell}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    // 기본 글자 크기에서는 48, 글자가 커지면 그만큼 늘어난다.
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 4,
    borderRadius: 5,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    columnGap: 10,
  },
  cell: {
    flex: 1,
  },
});
