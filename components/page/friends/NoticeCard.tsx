import { PopupButton, PopupButtonRow } from '@/components/page/friends/PopupButton';
import { PopupCard } from '@/components/page/friends/PopupCard';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
  /** 꺼진 색(같은 계열의 연한 색)으로 바뀌고 누를 수 없다. */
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
}: Props) {
  return (
    <PopupCard>
      {/* 제목 묶음과 추가 내용(신고 사유 목록) 사이는 12, 버튼까지는 25 (디자인 값) */}
      <View style={styles.top}>
        <View style={styles.header}>
          <View
            style={[styles.iconCircle, { backgroundColor: TONE_COLOR[tone] }]}
          >
            {icon}
          </View>
          <View style={styles.texts}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.description}>{description}</Text>
          </View>
        </View>
        {children}
      </View>

      <PopupButtonRow>
        {secondary && (
          <PopupButton label={secondary.label} onPress={secondary.onPress} />
        )}
        <PopupButton
          variant={tone}
          label={primary.label}
          onPress={primary.onPress}
          loading={primary.loading}
          disabled={primary.disabled}
        />
      </PopupButtonRow>
    </PopupCard>
  );
}

const styles = StyleSheet.create({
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
});
