import BlockIcon from '@/assets/icons/friends/ic_block.svg';
import MoreIcon from '@/assets/icons/friends/ic_more.svg';
import ReportIcon from '@/assets/icons/friends/ic_report.svg';
import { SocialModal } from '@/components/page/friends/SocialModal';
import { useFriendProfileQuery } from '@/hooks/queries/useSocialQuery';
import type { Friend } from '@/types/models/social';
import { getFriendPuppyGifSource, getProfileDogImage } from '@/utils/dogMapper';
import { Image as Gif } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getDrinkText, getDrinkTextColor } from './drinkText';

interface Props {
  /** 프로필을 볼 친구. null이면 팝업이 닫힌다. */
  friend: Friend | null;
  onClose: () => void;
  onReport: (friend: Friend) => void;
  onBlock: (friend: Friend) => void;
}

/**
 * 친구 프로필 팝업: 레벨·이름·강아지 이름, 음주 문구, 레벨에 맞는 강아지(진화 단계 gif).
 * 목록 데이터로 바로 그리고, 프로필 API 응답이 오면 레벨·견종을 최신 값으로 바꾼다.
 * 음주 문구는 프로필 API에 없어서 목록 데이터를 그대로 쓴다.
 */
export function FriendProfileModal({
  friend,
  onClose,
  onReport,
  onBlock,
}: Props) {
  // 닫히는 동안 friend가 null이어도 내용이 비지 않도록 마지막 값을 쓴다.
  const lastFriendRef = useRef<Friend | null>(null);
  if (friend) lastFriendRef.current = friend;
  const shown = lastFriendRef.current;

  const { data: profile } = useFriendProfileQuery(friend?.userId ?? null);
  const [isMenuOpen, setMenuOpen] = useState(false);

  // 팝업을 열 때마다 메뉴는 닫힌 상태로 시작한다.
  useEffect(() => {
    if (friend) setMenuOpen(false);
  }, [friend]);

  if (!shown) return null;

  const level = profile?.level ?? shown.level;
  const puppyType = profile?.puppyType ?? shown.puppyType;
  const puppyName = profile?.puppyName ?? shown.puppyName;
  const drinkText = getDrinkText(shown.drinkStatus, shown.username);

  const selectMenu = (action: (target: Friend) => void) => {
    setMenuOpen(false);
    action(shown);
  };

  return (
    <SocialModal visible={friend !== null} onClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Image source={getProfileDogImage(puppyType)} style={styles.avatar} />
          <View style={styles.texts}>
            {/* [레벨 배지] [사용자 이름] [강아지 이름]을 나란히 두고, 앞 칸 옆에 다 안
                들어가는 항목은 통째로 다음 줄로 넘긴다. (친구 목록과 같은 방식)
                예) 이름이 길면 '배지 / 사용자 이름 / 강아지 이름' 세 줄.
                한 줄 전체보다도 긴 이름만 그 안에서 줄바꿈된다. 잘리는 글자는 없다. */}
            <View style={styles.nameRow}>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Level {level}</Text>
              </View>
              <Text style={styles.name}>{shown.username}</Text>
              <Text style={styles.puppyName}>{puppyName}</Text>
            </View>
            {/* 음주 문구는 항상 다음 줄. 길면 그 안에서 줄바꿈되고 잘리지 않는다. */}
            {!!drinkText && (
              <Text
                style={[
                  styles.drinkText,
                  { color: getDrinkTextColor(shown.drinkStatus) },
                ]}
              >
                {drinkText}
              </Text>
            )}
          </View>
          {/* 프로필 사진과 같은 높이 칸의 가운데 → 글자가 여러 줄이어도 사진과 나란히 맨 위 */}
          <View style={styles.moreSlot}>
            <TouchableOpacity
              style={styles.moreButton}
              onPress={() => setMenuOpen((open) => !open)}
              hitSlop={10}
              accessibilityLabel='더보기'
            >
              <MoreIcon width={4} height={18} />
            </TouchableOpacity>
          </View>
        </View>

        <Gif
          source={getFriendPuppyGifSource(puppyType, level)}
          style={styles.puppy}
          contentFit='contain'
          accessibilityLabel={`${puppyName} Level ${level}`}
        />

        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Text style={styles.closeLabel}>닫기</Text>
        </TouchableOpacity>

        {/* 메뉴가 열려 있으면 팝업 전체를 투명하게 덮어, 메뉴 바깥(글자·강아지·버튼 포함)
            어디를 눌러도 메뉴만 닫히게 한다. 내용물보다 위, 메뉴보다 아래 층이어야 한다.
            (RN 터치는 맨 위 요소에서 부모로만 올라가고, 아래에 깔린 형제로는 가지 않는다) */}
        {isMenuOpen && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityLabel='메뉴 닫기'
          />
        )}

        {isMenuOpen && (
          <View style={styles.menu}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => selectMenu(onBlock)}
              activeOpacity={0.7}
            >
              <BlockIcon width={20} height={20} />
              <Text style={[styles.menuLabel, styles.grayLabel]}>차단하기</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => selectMenu(onReport)}
              activeOpacity={0.7}
            >
              <ReportIcon width={20} height={20} />
              <Text style={[styles.menuLabel, styles.redLabel]}>신고하기</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SocialModal>
  );
}

/** 프로필 사진 크기. 글자 영역 최소 높이와 더보기 칸 높이도 여기에 맞춘다. */
const AVATAR_SIZE = 40;

const styles = StyleSheet.create({
  container: {
    width: 336,
    maxWidth: '90%',
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  // 사진·글자·더보기를 위에 붙인다. 글자가 여러 줄이 되어도 사진과 더보기는 내려가지 않는다.
  header: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    columnGap: 16,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  },
  // 최소 높이를 사진에 맞추고 세로 가운데 정렬 → 글자가 짧을 때는 사진 가운데에 온다.
  texts: {
    flex: 1,
    minHeight: AVATAR_SIZE,
    justifyContent: 'center',
    rowGap: 4,
  },
  moreSlot: {
    height: AVATAR_SIZE,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 4,
  },
  levelBadge: {
    paddingHorizontal: 8,
    borderRadius: 15,
    backgroundColor: '#0FD380',
  },
  levelText: {
    fontSize: 8,
    lineHeight: 17.6,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // maxWidth 100%: 한 줄 전체보다 긴 이름만 그 안에서 줄바꿈된다.
  name: {
    maxWidth: '100%',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.54,
    color: '#3C3C3C',
  },
  puppyName: {
    maxWidth: '100%',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: '#868686',
  },
  drinkText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  moreButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puppy: {
    width: 200,
    height: 200,
  },
  closeButton: {
    alignSelf: 'stretch',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
    backgroundColor: '#F1F1F1',
  },
  closeLabel: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#868686',
  },
  // 더보기 버튼 바로 아래, 오른쪽 끝에 맞춘다. (디자인: 팝업 오른쪽 15, 위 55)
  menu: {
    position: 'absolute',
    top: 55,
    right: 15,
    width: 150,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 4px 16px 0px rgba(0, 0, 0, 0.15)',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    paddingLeft: 14,
    paddingRight: 20,
    paddingVertical: 10,
  },
  menuLabel: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  grayLabel: {
    color: '#777777',
  },
  redLabel: {
    color: '#FE877C',
  },
});
