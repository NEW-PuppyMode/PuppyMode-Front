import { getProfileDogImage } from '@/utils/dogMapper';
import type { ReactNode } from 'react';
import {
  Image,
  type StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';

interface Props {
  username: string;
  puppyName: string;
  level: number;
  puppyType: string;
  /** 이름 아래 한 줄 문구 (예: 음주 문구). 없으면 생략 */
  subText?: string | null;
  subTextColor?: string;
  /** 오른쪽 버튼 영역 */
  right?: ReactNode;
  /** 카드를 눌렀을 때 (없으면 눌리지 않는 카드). 오른쪽 버튼은 각자 따로 눌린다. */
  onPress?: () => void;
  /** 카드 겉모양 덮어쓰기 (예: 차단 관리의 구분선 줄) */
  style?: StyleProp<ViewStyle>;
}

/** 받은 요청·내 친구 목록이 함께 쓰는 한 줄 카드 */
export function FriendRow({
  username,
  puppyName,
  level,
  puppyType,
  subText,
  subTextColor = '#868686',
  right,
  onPress,
  style,
}: Props) {
  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View style={styles.left}>
        <Image
          source={getProfileDogImage(puppyType)}
          style={styles.avatar}
          accessibilityIgnoresInvertColors
        />
        <View style={styles.texts}>
          {/* 이름이 길면 강아지·레벨이 다음 줄로 내려간다. (디자인 첫 번째 친구 참고) */}
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {username}
            </Text>
            <Text style={styles.meta}>
              {puppyName} · LV.{level}
            </Text>
          </View>
          {!!subText && (
            <Text
              style={[styles.subText, { color: subTextColor }]}
              numberOfLines={1}
            >
              {subText}
            </Text>
          )}
        </View>
      </View>
      {right}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 16,
  },
  avatar: {
    width: 40,
    height: 40,
  },
  texts: {
    flex: 1,
    rowGap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 4,
  },
  name: {
    maxWidth: '100%',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.54,
    color: '#3C3C3C',
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: '#868686',
  },
  subText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
