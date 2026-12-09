import BackIcon from '@/assets/icons/ic_left_arrow.svg';
import PlusIcon from '@/assets/icons/ic_plus.svg';
import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  /** 오른쪽 + 버튼 (친구 추가) */
  onPressAdd?: () => void;
}

export function FriendsHeader({ onPressAdd }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.back()}
        hitSlop={10}
        accessibilityLabel='뒤로 가기'
      >
        <BackIcon width={10} height={18} />
      </TouchableOpacity>

      <Text style={styles.title}>친구</Text>

      <TouchableOpacity
        style={styles.iconButton}
        onPress={onPressAdd}
        hitSlop={10}
        accessibilityLabel='친구 추가'
      >
        <PlusIcon width={18} height={18} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  // 기본 글자 크기에서는 60, 글자가 커지면 그만큼 늘어난다.
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#F8F8F8',
  },
  iconButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
    color: '#282828',
  },
});
