import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface Choice<T> {
  value: T;
  label: string;
}

interface Props<T> {
  options: Choice<T>[];
  /** 고른 값. 없으면 null */
  selected: T | null;
  onSelect: (value: T) => void;
}

/** 하나만 고르는 목록. 응원 문구 선택과 신고 사유 선택이 같이 쓴다. */
export function ChoiceList<T extends string | number>({
  options,
  selected,
  onSelect,
}: Props<T>) {
  return (
    <View style={styles.list}>
      {options.map(({ value, label }) => {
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
