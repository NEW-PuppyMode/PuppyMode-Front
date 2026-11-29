import ClockGrayIcon from '@/assets/icons/friends/ic_clock_gray.svg';
import ClockGreenIcon from '@/assets/icons/friends/ic_clock_green.svg';
import LetterIcon from '@/assets/icons/friends/ic_letter.svg';
import type { ReceivedCheer } from '@/types/models/social';
import { getProfileDogImage } from '@/utils/dogMapper';
import { Image, StyleSheet, Text, View } from 'react-native';

/** 사라지는 시각 안내. 오늘 사라지는 응원은 초록으로 강조한다. */
const EXPIRY = {
  TODAY: { text: '오늘 밤 12시에 사라져요', color: '#0FD380', Icon: ClockGreenIcon },
  TOMORROW: { text: '내일 밤 12시에 사라져요', color: '#C1C1C1', Icon: ClockGrayIcon },
} as const;

export function CheerCard({ cheer }: { cheer: ReceivedCheer }) {
  const expiry = EXPIRY[cheer.expiresIn] ?? EXPIRY.TOMORROW;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Image
          source={getProfileDogImage(cheer.sender.puppyType)}
          style={styles.avatar}
        />
        <Text style={styles.headerText} numberOfLines={2}>
          <Text style={styles.senderName}>{cheer.sender.username} </Text>
          님이 응원을 보냈어요!
        </Text>
      </View>

      <View style={styles.messageBox}>
        <View style={styles.letterIcon}>
          <LetterIcon width={19.5} height={15} />
        </View>
        <Text style={styles.message}>“{cheer.message}”</Text>
      </View>

      <View style={styles.expiry}>
        <View style={styles.clockIcon}>
          <expiry.Icon width={13.67} height={13.67} />
        </View>
        <Text style={[styles.expiryText, { color: expiry.color }]}>
          {expiry.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    rowGap: 8,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#CBF1D3',
    backgroundColor: '#F2FFF4',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
  },
  headerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
    color: '#777777',
  },
  senderName: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.54,
    color: '#3C3C3C',
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  letterIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#282828',
  },
  expiry: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
  },
  clockIcon: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiryText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
