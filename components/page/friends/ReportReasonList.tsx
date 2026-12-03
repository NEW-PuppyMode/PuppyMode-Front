import type { ComplaintReason } from '@/types/models/social';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/** 신고 사유와 화면 문구 (API 문서의 reason 값 순서) */
export const REPORT_REASONS: { value: ComplaintReason; label: string }[] = [
  { value: 'INAPPROPRIATE_NICKNAME', label: '부적절한 닉네임' },
  { value: 'INAPPROPRIATE_PUPPY_NAME', label: '부적절한 강아지 이름' },
  { value: 'ABUSE_HARASSMENT', label: '욕설 또는 괴롭힘' },
  { value: 'SPAM_AD', label: '스팸 또는 광고' },
  { value: 'OTHER', label: '기타' },
];

interface Props {
  selected: ComplaintReason | null;
  onSelect: (reason: ComplaintReason) => void;
}

/** 신고 사유 선택 목록. 모양은 응원 문구 선택과 같다. */
export function ReportReasonList({ selected, onSelect }: Props) {
  return (
    <View style={styles.list}>
      {REPORT_REASONS.map(({ value, label }) => {
        const isSelected = value === selected;
        return (
          <TouchableOpacity
            key={value}
            style={[styles.choice, isSelected && styles.choiceOn]}
            onPress={() => onSelect(value)}
            activeOpacity={0.7}
            accessibilityRole='radio'
            accessibilityState={{ selected: isSelected }}
          >
            <Text style={[styles.label, isSelected && styles.labelOn]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    rowGap: 8,
  },
  choice: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  choiceOn: {
    borderColor: '#00A775',
    backgroundColor: '#F2FFF4',
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    color: '#777777',
    textAlign: 'center',
  },
  labelOn: {
    color: '#00A775',
  },
});
