import { ThemedText } from '@/components/ThemedText';
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

type SpeechBubbleProps = {
  children: React.ReactNode;
  variant?: 'puppy' | 'user';
  onPress?: () => void;
  /** 지정 시 말풍선 최소 높이를 고정해, 줄 수가 달라도 높이를 일정하게 유지한다. */
  minHeight?: number;
  /** 아래쪽 꼬리(화살표) 크기 배율. 기본 1. */
  tailScale?: number;
};

// user 말풍선(술 마셨어/안 마셨어): Figma 값. 바깥 여백은 두지 않고, 하단바와의
// 간격은 부모(app/home.tsx)의 gap이 정한다.
const USER_SHADOW = '0px 0px 5px 0px rgba(147, 108, 73, 0.2)';

export function SpeechBubble({
  children,
  variant = 'puppy',
  onPress,
  minHeight,
  tailScale = 1,
}: SpeechBubbleProps) {
  const isUser = variant === 'user';

  const bgColor = isUser
    ? 'bg-green-050 rounded-[15px] px-7 py-3'
    : 'w-full bg-cream-200 rounded-xl py-4';
  const tailColor = isUser ? '#F2FFF4' : '#FFFCF6';
  const textStyle = isUser
    ? 'text-gray-950 text-[13px] leading-5 font-semibold text-center'
    : 'text-gray-950 text-[20px] leading-7 font-bold text-center';

  // 꼬리: puppy 12x8, user 15x10 (Figma)
  const tailHalfWidth = (isUser ? 7.5 : 6) * tailScale;
  const tailHeight = (isUser ? 10 : 8) * tailScale;

  const Content = (
    <Animated.View
      className={`${bgColor}`}
      style={[
        minHeight ? { minHeight, justifyContent: 'center' } : undefined,
        isUser ? { boxShadow: USER_SHADOW } : undefined,
      ]}
    >
      <ThemedText className={textStyle}>{children}</ThemedText>
    </Animated.View>
  );

  // 사각 말풍선과 꼬리가 한 덩어리로 커지도록 애니메이션은 바깥에 한 번만 건다.
  return (
    <Animated.View
      className={isUser ? 'items-center' : 'items-center mt-8 mb-4'}
      entering={ZoomIn.duration(300).springify()}
    >
      {onPress ? (
        <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
          {Content}
        </TouchableOpacity>
      ) : (
        Content
      )}

      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: tailHalfWidth,
          borderRightWidth: tailHalfWidth,
          borderTopWidth: tailHeight,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: tailColor,
          marginTop: -1,
        }}
      />
    </Animated.View>
  );
}
