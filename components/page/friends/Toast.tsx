import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DURATION_MS = 2000;

interface Props {
  /** 보여줄 문구. null이면 숨김 */
  message: string | null;
  onHide: () => void;
}

/**
 * 임시 토스트 (친구 요청 결과 안내용).
 * 디자인이 나오면 교체한다. 화면 아래에 잠깐 떴다가 사라지고, 터치를 막지 않는다.
 */
export function Toast({ message, onHide }: Props) {
  const { bottom } = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHide, DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, onHide]);

  if (!message) return null;

  return (
    <View
      pointerEvents='none'
      style={[styles.wrapper, { bottom: bottom + 32 }]}
      accessibilityLiveRegion='polite'
    >
      <View style={styles.toast}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toast: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: 'rgba(40, 40, 40, 0.9)',
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
