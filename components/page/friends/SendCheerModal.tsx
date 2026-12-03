import LetterLightIcon from '@/assets/icons/friends/ic_letter_light.svg';
import { ChoiceList } from '@/components/page/friends/ChoiceList';
import { PopupButton, PopupButtonRow } from '@/components/page/friends/PopupButton';
import { PopupCard } from '@/components/page/friends/PopupCard';
import { SocialModal } from '@/components/page/friends/SocialModal';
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
    <SocialModal visible={friend !== null} onClose={onClose}>
      <PopupCard>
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

            <ChoiceList
              options={templates.map((template) => ({
                value: template.id,
                label: template.message,
              }))}
              selected={templateId}
              onSelect={setTemplateId}
            />
          </>
        )}

        <PopupButtonRow>
          <PopupButton label='취소' onPress={onClose} />
          <PopupButton
            variant='green'
            label='보내기'
            onPress={handleSend}
            disabled={!canSend}
          />
        </PopupButtonRow>
      </PopupCard>
    </SocialModal>
  );
}

const styles = StyleSheet.create({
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
});
