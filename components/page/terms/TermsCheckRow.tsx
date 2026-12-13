import CheckOffIcon from '@/assets/icons/terms/ic_check_off.svg';
import CheckOnIcon from '@/assets/icons/terms/ic_check_on.svg';
import ChevronRightIcon from '@/assets/icons/terms/ic_chevron_right.svg';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * 약관 체크 한 줄 (Figma: 약관 01·02, 약관 재동의 팝업).
 * [체크박스] [필수 칩] 문구 ........ [보기 >]
 *
 * 줄 어디를 눌러도 체크가 바뀌고, '보기'만 따로 전문을 연다.
 * 신규 가입자 약관 화면과 기존 회원 재동의 팝업이 같이 쓴다.
 */
interface Props {
  label: string;
  checked: boolean;
  onToggle: () => void;
  /** '필수' 칩을 붙일지. '전체 동의하기' 줄에는 붙이지 않는다. */
  required?: boolean;
  /** 있으면 오른쪽에 '보기 >'를 그리고 누르면 부른다. */
  onPressView?: () => void;
}

export function TermsCheckRow({
  label,
  checked,
  onToggle,
  required = false,
  onPressView,
}: Props) {
  const CheckIcon = checked ? CheckOnIcon : CheckOffIcon;

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.toggleArea}
        onPress={onToggle}
        accessibilityRole='checkbox'
        accessibilityState={{ checked }}
        accessibilityLabel={required ? `필수 ${label}` : label}
      >
        <CheckIcon width={24} height={24} />
        {required && (
          <View style={styles.chip}>
            <Text style={styles.chipText}>필수</Text>
          </View>
        )}
        <Text
          style={[styles.label, { marginLeft: required ? 8 : 12 }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>

      {onPressView && (
        <TouchableOpacity
          style={styles.view}
          onPress={onPressView}
          hitSlop={8}
          accessibilityRole='button'
          accessibilityLabel={`${label} 보기`}
        >
          <Text style={styles.viewText}>보기</Text>
          <ChevronRightIcon width={20} height={20} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 24,
  },
  toggleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    marginLeft: 12,
    paddingHorizontal: 10,
    borderRadius: 29,
    backgroundColor: '#0FD380', // green-500
  },
  chipText: {
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
    color: '#FBFFFC', // green-000
  },
  label: {
    // 체크박스 → 문구는 12, 칩 → 문구는 8 (Figma). marginLeft는 칩 여부로 정한다.
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    color: '#282828',
  },
  view: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 2,
    marginLeft: 8,
  },
  viewText: {
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
    color: '#9D9D9D', // grayscale-450
  },
});
