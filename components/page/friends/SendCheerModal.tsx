import LetterLightIcon from '@/assets/icons/friends/ic_letter_light.svg';
import DefaultModal from '@/components/common/DefaultModal';
import { useSendCheerMutation } from '@/hooks/mutations/useSocialMutation';
import { useCheerTemplatesQuery } from '@/hooks/queries/useSocialQuery';
import type { Friend } from '@/types/models/social';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface Props {
  /** 응원할 친구. null이면 팝업이 닫힌다. */
  friend: Friend | null;
  onClose: () => void;
}

/** 응원 보내기 팝업: 분류(장난/위로/응원) 탭 → 문구 선택 → 보내기 */
export function SendCheerModal({ friend, onClose }: Props) {
  const templatesQuery = useCheerTemplatesQuery();
  const { mutate: sendCheer } = useSendCheerMutation();

  // 닫히는 애니메이션 동안 friend가 이미 null이라 제목의 이름이 비지 않도록 마지막 값을 쓴다.
  const lastFriendRef = useRef<Friend | null>(null);
  if (friend) lastFriendRef.current = friend;
  const shownName = lastFriendRef.current?.username ?? '';

  const categories = templatesQuery.data?.categories ?? [];
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [templateId, setTemplateId] = useState<number | null>(null);

  // 팝업을 열 때마다 첫 분류·선택 없음으로 시작한다.
  useEffect(() => {
    if (friend) {
      setCategoryIndex(0);
      setTemplateId(null);
    }
  }, [friend]);

  const templates = categories[categoryIndex]?.templates ?? [];
  const canSend = templateId !== null;

  const selectCategory = (index: number) => {
    setCategoryIndex(index);
    // 다른 분류로 넘어가면 보이지 않는 문구가 선택된 채로 남지 않게 지운다.
    setTemplateId(null);
  };

  const handleSend = () => {
    const targetDate = friend?.cheer.targetDate;
    if (!friend || templateId === null || !targetDate) return;
    // 버튼은 바로 '응원 보냄'으로 바뀌고(낙관적 업데이트), 팝업은 즉시 닫는다.
    sendCheer(
      { userId: friend.userId, templateId, targetDate },
      {
        onError: () =>
          Alert.alert('응원을 보내지 못했어요', '잠시 후 다시 시도해주세요.'),
      },
    );
    onClose();
  };

  return (
    <DefaultModal
      animationType='none'
      visible={friend !== null}
      setVisible={(visible) => !visible && onClose()}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <LetterLightIcon width={19.5} height={15} />
          </View>
          <View style={styles.headerTexts}>
            <Text style={styles.title}>
              {shownName}에게 응원 보내기
            </Text>
            <Text style={styles.subtitle}>응원의 한마디를 골라봐요!</Text>
          </View>
        </View>

        {templatesQuery.isLoading ? (
          <View style={styles.placeholder}>
            <ActivityIndicator color='#0FD380' />
          </View>
        ) : templatesQuery.isError ? (
          <View style={styles.placeholder}>
            <Text style={styles.subtitle}>응원 문구를 불러오지 못했어요</Text>
            <TouchableOpacity onPress={() => templatesQuery.refetch()}>
              <Text style={styles.retry}>다시 시도</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.segment}>
              {categories.map((category, index) => {
                const selected = index === categoryIndex;
                return (
                  <TouchableOpacity
                    key={category.category}
                    style={[styles.segmentItem, selected && styles.segmentOn]}
                    onPress={() => selectCategory(index)}
                    activeOpacity={0.7}
                    accessibilityRole='tab'
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.segmentLabel,
                        !selected && styles.segmentLabelOff,
                      ]}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.choices}>
              {templates.map((template) => {
                const selected = template.id === templateId;
                return (
                  <TouchableOpacity
                    key={template.id}
                    style={[styles.choice, selected && styles.choiceOn]}
                    onPress={() => setTemplateId(template.id)}
                    activeOpacity={0.7}
                    accessibilityRole='radio'
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[styles.choiceLabel, selected && styles.choiceLabelOn]}
                    >
                      {template.message}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.buttons}>
          <TouchableOpacity
            style={[styles.button, styles.cancel]}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={[styles.buttonLabel, styles.cancelLabel]}>취소</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, canSend ? styles.send : styles.sendOff]}
            onPress={handleSend}
            disabled={!canSend}
            activeOpacity={0.7}
            accessibilityState={{ disabled: !canSend }}
          >
            <Text style={[styles.buttonLabel, styles.sendLabel]}>보내기</Text>
          </TouchableOpacity>
        </View>
      </View>
    </DefaultModal>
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
    backgroundColor: '#0FD380',
  },
  headerTexts: {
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
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#777777',
    textAlign: 'center',
  },
  placeholder: {
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 8,
  },
  retry: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: '#0FD380',
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 40,
    backgroundColor: '#F1F1F1',
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 40,
  },
  segmentOn: {
    backgroundColor: '#FFFFFF',
  },
  segmentLabel: {
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
    color: '#555555',
  },
  segmentLabelOff: {
    opacity: 0.6,
  },
  choices: {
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
  choiceLabel: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    color: '#777777',
    textAlign: 'center',
  },
  choiceLabelOn: {
    color: '#00A775',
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
  cancel: {
    backgroundColor: '#F1F1F1',
  },
  send: {
    backgroundColor: '#0FD380',
  },
  sendOff: {
    backgroundColor: '#CBF1D3',
  },
  buttonLabel: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
  },
  cancelLabel: {
    color: '#868686',
  },
  sendLabel: {
    color: '#F2FFF4',
  },
});
