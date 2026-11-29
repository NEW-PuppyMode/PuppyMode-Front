import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type FriendsTabKey = 'friends' | 'cheers';

interface Props {
  selected: FriendsTabKey;
  onSelect: (tab: FriendsTabKey) => void;
  /** 받은 응원 탭 옆 빨간 숫자. 0이면 숨긴다. */
  unreadCheerCount: number;
}

const TABS: { key: FriendsTabKey; label: string }[] = [
  { key: 'friends', label: '친구 목록' },
  { key: 'cheers', label: '받은 응원' },
];

export function FriendsTabs({ selected, onSelect, unreadCheerCount }: Props) {
  return (
    <View style={styles.container}>
      {TABS.map(({ key, label }) => {
        const isSelected = key === selected;
        const badge = key === 'cheers' ? unreadCheerCount : 0;
        return (
          <TouchableOpacity
            key={key}
            style={styles.tab}
            activeOpacity={0.7}
            onPress={() => onSelect(key)}
            accessibilityRole='tab'
            accessibilityState={{ selected: isSelected }}
          >
            {/* 배지는 글자 오른쪽에 띄워서, 글자가 탭 가운데에 그대로 있게 한다. */}
            <View>
              <Text
                style={[styles.label, isSelected && styles.labelSelected]}
              >
                {label}
              </Text>
              {badge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {badge > 99 ? '99+' : badge}
                  </Text>
                </View>
              )}
            </View>
            <View
              style={[
                styles.underline,
                isSelected && styles.underlineSelected,
              ]}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#F8F8F8',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 8,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    letterSpacing: -0.16,
    color: '#C1C1C1',
    marginBottom: 8,
  },
  labelSelected: {
    color: '#0FD380',
  },
  badge: {
    position: 'absolute',
    left: '100%',
    top: 2,
    marginLeft: 8,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#FE877C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 17.6,
    fontWeight: '700',
    color: '#FBFFFC',
  },
  underline: {
    alignSelf: 'stretch',
    height: 3,
    backgroundColor: '#EBEBEB',
  },
  underlineSelected: {
    backgroundColor: '#0FD380',
  },
});
