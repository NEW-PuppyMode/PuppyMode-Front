import { StyleSheet, Text, TouchableOpacity } from 'react-native';

type Variant = 'primary' | 'gray' | 'neutral' | 'disabled';

interface Props {
  label: string;
  variant?: Variant;
  onPress?: () => void;
}

/**
 * 친구 목록의 둥근 버튼: 수락(primary) · 거절(gray) · 응원하기(primary) · 응원 보냄(disabled)
 * · 차단 해제(neutral, 거절보다 진한 회색 글자)
 */
export function PillButton({ label, variant = 'primary', onPress }: Props) {
  const disabled = variant === 'disabled';
  return (
    <TouchableOpacity
      style={[styles.button, variant === 'primary' && styles.primary]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole='button'
      accessibilityState={{ disabled }}
    >
      <Text style={[styles.label, LABEL_COLOR[variant]]}>{label}</Text>
    </TouchableOpacity>
  );
}

const LABEL_COLOR = {
  primary: { color: '#FBFFFC' },
  gray: { color: '#9D9D9D' },
  neutral: { color: '#777777' },
  disabled: { color: '#C1C1C1' },
} as const;

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 30,
    backgroundColor: '#F8F8F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: '#0FD380',
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
});
