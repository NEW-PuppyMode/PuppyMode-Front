import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type Tone = 'red' | 'green';

const TONE_COLOR: Record<Tone, string> = {
  red: '#FE877C',
  green: '#0FD380',
};

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** 처리 중이면 글자 대신 로딩을 보여주고 누를 수 없다. */
  loading?: boolean;
  disabled?: boolean;
}

interface Props {
  /** 아이콘 원과 주 버튼의 색 */
  tone: Tone;
  icon: ReactNode;
  title: string;
  description: string;
  /** 오른쪽(주) 버튼. secondary가 없으면 가로 전체를 쓴다. */
  primary: ButtonProps;
  /** 왼쪽 회색 버튼 (예: 닫기) */
  secondary?: Pick<ButtonProps, 'label' | 'onPress'>;
  /** 제목·설명과 버튼 사이에 들어갈 내용 (예: 신고 사유 목록) */
  children?: ReactNode;
  /** 주 버튼이 꺼져 있을 때 색. 기본은 같은 색을 흐리게 */
  primaryDisabledColor?: string;
}

/**
 * 아이콘 원 + 제목 + 설명 + 버튼으로 된 안내 카드.
 * 차단 확인 · 차단 완료 · 신고 사유 선택 · 신고 접수 팝업이 함께 쓴다.
 */
export function NoticeCard({
  tone,
  icon,
  title,
  description,
  primary,
  secondary,
  children,
  primaryDisabledColor,
}: Props) {
  const color = TONE_COLOR[tone];
  const primaryDisabled = primary.disabled || primary.loading;

  return (
    <View style={styles.container}>
      {/* 제목 묶음과 추가 내용(신고 사유 목록) 사이는 12, 버튼까지는 25 (디자인 값) */}
      <View style={styles.top}>
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: color }]}>
            {icon}
          </View>
          <View style={styles.texts}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.description}>{description}</Text>
          </View>
        </View>
        {children}
      </View>

      <View style={styles.buttons}>
        {secondary && (
          <TouchableOpacity
            style={[styles.button, styles.secondary]}
            onPress={secondary.onPress}
            activeOpacity={0.7}
          >
            <Text style={[styles.buttonLabel, styles.secondaryLabel]}>
              {secondary.label}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor:
                primary.disabled && primaryDisabledColor
                  ? primaryDisabledColor
                  : color,
            },
          ]}
          onPress={primary.onPress}
          disabled={primaryDisabled}
          activeOpacity={0.7}
          accessibilityState={{ disabled: primaryDisabled }}
        >
          {primary.loading ? (
            <ActivityIndicator color='#F2FFF4' />
          ) : (
            <Text style={[styles.buttonLabel, styles.primaryLabel]}>
              {primary.label}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 336,
    maxWidth: '90%',
    rowGap: 25,
    paddingTop: 25,
    paddingBottom: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  top: {
    rowGap: 12,
  },
  header: {
    alignItems: 'center',
    rowGap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    alignItems: 'center',
    rowGap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.54,
    color: '#555555',
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#777777',
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    columnGap: 10,
  },
  button: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
  secondary: {
    backgroundColor: '#F1F1F1',
  },
  buttonLabel: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
  },
  secondaryLabel: {
    color: '#868686',
  },
  primaryLabel: {
    color: '#F2FFF4',
  },
});
