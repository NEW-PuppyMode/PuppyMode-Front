import StampReadImage from '@/assets/images/friends/stamp_read.png';
import StampUnreadImage from '@/assets/images/friends/stamp_unread.png';
import type { ReceivedCheer } from '@/types/models/social';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  cheer: ReceivedCheer;
  /** 이번에 탭에 들어올 때 안 읽은 응원이었는지. 초록 카드 + 빈 발바닥 우표로 보여준다. */
  isNew: boolean;
  /** 새 응원 카드를 누르면 읽은 카드로 바꾼다. 이미 읽은 카드는 눌리지 않는다. */
  onPress?: () => void;
}

export function CheerCard({ cheer, isNew, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!isNew}
      style={[styles.card, isNew && styles.cardNew]}
    >
      <View style={styles.texts}>
        <Text style={styles.message}>“{cheer.message}”</Text>
        <Text style={styles.sender} numberOfLines={1}>
          {cheer.sender.username}
          <Text style={styles.senderSuffix}> 님이 보낸 응원</Text>
        </Text>
      </View>

      {/* 우표 이미지는 테두리·소인 물결까지 한 장에 들어 있다. (3x 이미지) */}
      <Image
        source={isNew ? StampUnreadImage : StampReadImage}
        style={styles.stamp}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    // 읽은 카드에도 배경색과 같은 테두리를 둔다. 새 카드만 테두리가 있으면
    // 눌러서 읽음으로 바뀔 때 높이가 1px씩 줄어 카드가 들썩이고,
    // Android에서는 테두리가 사라지면서 카드 안 내용이 통째로 안 보이는 문제가 있었다.
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  cardNew: {
    borderColor: '#CBF1D3',
    backgroundColor: '#F2FFF4',
  },
  // 카드 높이는 우표(위아래 10)와 글자(위아래 16) 중 큰 쪽을 따른다.
  // 평소엔 우표가 더 커서 우표 기준 10px, 글자가 길어지면 최소 16px 여백이 생긴다.
  texts: {
    flex: 1,
    paddingVertical: 16,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
    color: '#282828',
  },
  sender: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#868686',
  },
  senderSuffix: {
    fontSize: 11,
  },
  // 디자인처럼 소인 물결이 글자 영역 끝을 살짝(11px) 덮게 해서 글자 폭을 244로 맞춘다.
  stamp: {
    width: 89,
    height: 181 / 3,
    marginLeft: -11,
    marginVertical: 10,
    opacity: 0.8,
  },
});
