import { ThemedText } from '@/components/ThemedText';
import React from 'react';
import { StyleProp, TouchableOpacity, ViewStyle } from 'react-native';

type IconButtonProps = {
  icon?: React.ReactNode;
  iconColor?: string;
  text: string;
  onPress?: () => void;
  variant?: 'primary' | 'lightgreen' | 'ghost';
  disabled?: boolean;
  containerClassName?: string;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  text,
  onPress,
  variant = 'ghost',
  disabled = false,
  containerClassName,
  style,
}: IconButtonProps) {
  // Figma: px 12 / py 10, 아이콘-텍스트 간격 6, 모서리 10
  const baseContainer =
    'flex-row flex-1 items-center px-3 py-2.5 rounded-[10px] border';

  const containerVariants = {
    primary: disabled
      ? 'bg-green-050 border-green-300 opacity-50'
      : 'bg-green-050 border-green-500',
    lightgreen: disabled
      ? 'bg-green-000 border-green-warm-100 opacity-50'
      : 'bg-green-000 border-green-warm-100',
    ghost: disabled
      ? 'bg-white border-grayscale-200 opacity-50'
      : 'bg-white border-grayscale-200',
  };

  const baseText =
    'flex-1 font-pretendard text-[12px] leading-6 font-medium text-left';

  const textVariants = {
    primary: disabled ? 'text-green-300' : 'text-green-500',
    lightgreen: disabled ? 'text-green-300' : 'text-green-950',
    ghost: disabled ? 'text-grayscale-300' : 'text-grayscale-950',
  };

  return (
    <TouchableOpacity
      onPress={disabled ? undefined : onPress}
      activeOpacity={disabled ? 1 : 0.7}
      className={`${baseContainer} ${containerVariants[variant]} ${containerClassName ?? ''}`}
      style={[{ columnGap: 6 }, style]}
      disabled={disabled}
    >
      {icon}

      <ThemedText className={`${baseText} ${textVariants[variant]}`}>
        {text}
      </ThemedText>
    </TouchableOpacity>
  );
}
