import BlockIcon from '@/assets/icons/friends/ic_block.svg';
import MoreIcon from '@/assets/icons/friends/ic_more.svg';
import ReportIcon from '@/assets/icons/friends/ic_report.svg';
import UserMinusIcon from '@/assets/icons/friends/ic_user_minus.svg';
import { PopupButton } from '@/components/page/friends/PopupButton';
import { PopupCard } from '@/components/page/friends/PopupCard';
import { useFriendProfileQuery } from '@/hooks/queries/useSocialQuery';
import type { DrinkStatus, PuppyType } from '@/types/models/social';
import { getFriendPuppyGifSource, getProfileDogImage } from '@/utils/dogMapper';
import { Image as Gif } from 'expo-image';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getDrinkText, getDrinkTextColor } from './drinkText';

/** 프로필에 보여줄 사용자. 친구(Friend)와 받은 요청(ReceivedFriendRequest) 모두 이 모양을 갖는다. */
export interface ProfileUser {
  userId: number;
  username: string;
  puppyName: string;
  level: number;
  puppyType: PuppyType;
  /** 친구만 있다. 없으면 음주 문구를 보여주지 않는다. */
  drinkStatus?: DrinkStatus;
}

interface Props {
  user: ProfileUser;
  /**
   * 프로필 API로 레벨·견종을 최신 값으로 바꿀지.
   * 프로필 API는 친구만 조회할 수 있어서, 받은 요청이면 false로 목록 데이터만 쓴다.
   */
  fetchLatest: boolean;
  onClose: () => void;
  onReport: () => void;
  /** 없으면 메뉴에 친구 삭제를 보여주지 않는다. (받은 요청은 아직 친구가 아니다) */
  onDelete?: () => void;
  /** 없으면 메뉴에 차단하기를 보여주지 않는다. (차단 API는 친구만 가능) */
  onBlock?: () => void;
}

/**
 * 프로필 카드: 레벨·이름·강아지 이름, 음주 문구(친구만), 레벨에 맞는 강아지(진화 단계 gif).
 * 목록 데이터로 바로 그리고, 친구면 프로필 API 응답이 오면 레벨·견종을 최신 값으로 바꾼다.
 * 음주 문구는 프로필 API에 없어서 목록 데이터를 그대로 쓴다.
 * 팝업 틀(열고 닫기·다음 단계)은 FriendProfileModal이 맡는다.
 */
export function ProfileCard({
  user,
  fetchLatest,
  onClose,
  onReport,
  onDelete,
  onBlock,
}: Props) {
  const { data: profile } = useFriendProfileQuery(
    fetchLatest ? user.userId : null,
  );
  // 카드가 새로 그려질 때(팝업을 열 때)마다 메뉴는 닫힌 상태로 시작한다.
  const [isMenuOpen, setMenuOpen] = useState(false);

  const level = profile?.level ?? user.level;
  const puppyType = profile?.puppyType ?? user.puppyType;
  const puppyName = profile?.puppyName ?? user.puppyName;
  const drinkStatus = user.drinkStatus;
  const drinkText = drinkStatus
    ? getDrinkText(drinkStatus, user.username)
    : null;

  const selectMenu = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <PopupCard style={styles.card}>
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
            <Text style={styles.name}>{user.username}</Text>
            <Text style={styles.puppyName}>{puppyName}</Text>
          </View>
          {/* 음주 문구는 항상 다음 줄. 길면 그 안에서 줄바꿈되고 잘리지 않는다. */}
          {!!drinkText && drinkStatus && (
            <Text
              style={[
                styles.drinkText,
                { color: getDrinkTextColor(drinkStatus) },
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

      <PopupButton label='닫기' onPress={onClose} />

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
          {onDelete && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => selectMenu(onDelete)}
              activeOpacity={0.7}
            >
              {/* 아이콘 파일이 20 칸 안의 그림 부분만이라, 디자인의 칸 안 위치에 놓는다. */}
              <View style={styles.menuIconSlot}>
                <UserMinusIcon
                  width={16.9333}
                  height={18.275}
                  style={styles.userMinusIcon}
                />
              </View>
              <Text style={[styles.menuLabel, styles.grayLabel]}>
                친구 삭제
              </Text>
            </TouchableOpacity>
          )}
          {onBlock && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => selectMenu(onBlock)}
              activeOpacity={0.7}
            >
              <BlockIcon width={20} height={20} />
              <Text style={[styles.menuLabel, styles.grayLabel]}>차단하기</Text>
            </TouchableOpacity>
          )}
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
    </PopupCard>
  );
}

/** 프로필 사진 크기. 글자 영역 최소 높이와 더보기 칸 높이도 여기에 맞춘다. */
const AVATAR_SIZE = 40;

const styles = StyleSheet.create({
  // 위 여백 15, 항목 사이 간격 없음 (디자인 값)
  card: {
    rowGap: 0,
    paddingTop: 15,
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
  menuIconSlot: {
    width: 20,
    height: 20,
  },
  // 디자인 값: 20 칸 아래에서 0.52, 왼쪽에서 1.2
  userMinusIcon: {
    position: 'absolute',
    left: 1.2,
    bottom: 0.52,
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
