import { useThemeColor } from '@/hooks/useThemeColor';
import React from 'react';
import {
  TextInput as RNTextInput,
  StyleSheet,
  Text,
  TextInputProps,
  View,
} from 'react-native';

type Props = TextInputProps & {
  value: string;
};

/** 입력할 수 있는 최대 글자 수. 오른쪽 글자 수 표시(n/10)에도 쓴다. */
const MAX_LENGTH = 10;

export function TextInput({ value, style, ...props }: Props) {
  const placeholderTextColor = useThemeColor(
    { light: '#BABABA', dark: '#777777' },
    'text',
  );

  const baseClass = `
    rounded-3xl
    px-4
    py-3
    text-[16px]
    font-pretendard
  `;

  const hasValue = !!value.trim();
  const valueClass = hasValue
    ? 'bg-green-100 text-green-900 border border-green-500 '
    : 'bg-white text-grayscale-950';

  return (
    // 입력칸 오른쪽 안에 글자 수(현재/최대)를 겹쳐 보여준다.
    <View style={styles.wrapper}>
      <RNTextInput
        {...props}
        value={value}
        placeholderTextColor={placeholderTextColor}
        className={`${baseClass} ${valueClass}`}
        // 글자가 길어져도 글자 수 표시와 겹치지 않게 오른쪽을 비운다.
        style={[styles.input, style]}
        maxLength={MAX_LENGTH}
      />
      <Text
        style={[styles.counter, { color: hasValue ? '#0FD380' : '#BABABA' }]}
        pointerEvents='none'
      >
        {value.length}/{MAX_LENGTH}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: 'center',
  },
  input: {
    paddingRight: 64,
  },
  counter: {
    position: 'absolute',
    right: 16,
    fontSize: 13,
    fontWeight: '500',
  },
});
