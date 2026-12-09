/* eslint-disable @typescript-eslint/no-require-imports */
// main_dog_[강아지종]_[성장단계]_[반응상태].gif
const puppyGifs = {
  bichon: {
    growth1: {
      normal: require('@/assets/videos/dogs/main_dog_bichon_lv1_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_bichon_lv1_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_bichon_lv1_heart.gif'),
    },
    growth2: {
      normal: require('@/assets/videos/dogs/main_dog_bichon_lv2_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_bichon_lv2_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_bichon_lv2_heart.gif'),
    },
    growth3: {
      normal: require('@/assets/videos/dogs/main_dog_bichon_lv3_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_bichon_lv3_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_bichon_lv3_heart.gif'),
    },
  },
  poodle: {
    growth1: {
      normal: require('@/assets/videos/dogs/main_dog_poodle_lv1_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_poodle_lv1_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_poodle_lv1_heart.gif'),
    },
    growth2: {
      normal: require('@/assets/videos/dogs/main_dog_poodle_lv2_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_poodle_lv2_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_poodle_lv2_heart.gif'),
    },
    growth3: {
      normal: require('@/assets/videos/dogs/main_dog_poodle_lv3_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_poodle_lv3_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_poodle_lv3_heart.gif'),
    },
  },
  shiba: {
    growth1: {
      normal: require('@/assets/videos/dogs/main_dog_shiba_lv1_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_shiba_lv1_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_shiba_lv1_heart.gif'),
    },
    growth2: {
      normal: require('@/assets/videos/dogs/main_dog_shiba_lv2_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_shiba_lv2_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_shiba_lv2_heart.gif'),
    },
    growth3: {
      normal: require('@/assets/videos/dogs/main_dog_shiba_lv3_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_shiba_lv3_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_shiba_lv3_heart.gif'),
    },
  },
  welshcorgi: {
    growth1: {
      normal: require('@/assets/videos/dogs/main_dog_welshcorgi_lv1_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_welshcorgi_lv1_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_welshcorgi_lv1_heart.gif'),
    },
    growth2: {
      normal: require('@/assets/videos/dogs/main_dog_welshcorgi_lv2_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_welshcorgi_lv2_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_welshcorgi_lv2_heart.gif'),
    },
    growth3: {
      normal: require('@/assets/videos/dogs/main_dog_welshcorgi_lv3_normal.gif'),
      angry: require('@/assets/videos/dogs/main_dog_welshcorgi_lv3_angry.gif'),
      heart: require('@/assets/videos/dogs/main_dog_welshcorgi_lv3_heart.gif'),
    },
  },
};

import { ImageSourcePropType } from 'react-native';

const calendarDogImages = {
  bichon: {
    drunk: require('@/assets/images/calendar/calendar_dog_bichon_drunk.png'),
    sober: require('@/assets/images/calendar/calendar_dog_bichon_sober.png'),
  },
  poodle: {
    drunk: require('@/assets/images/calendar/calendar_dog_poodle_drunk.png'),
    sober: require('@/assets/images/calendar/calendar_dog_poodle_sober.png'),
  },
  siba: {
    drunk: require('@/assets/images/calendar/calendar_dog_siba_drunk.png'),
    sober: require('@/assets/images/calendar/calendar_dog_siba_sober.png'),
  },
  welshcorgi: {
    drunk: require('@/assets/images/calendar/calendar_dog_welshcorgi_drunk.png'),
    sober: require('@/assets/images/calendar/calendar_dog_welshcorgi_sober.png'),
  },
};

const unmarkedDrinkImage = require('@/assets/images/calendar/calendar_dog_empty.png');

export const getCalendarDogImage = (
  levelName: string,
  isDrink: boolean | null | undefined,
): ImageSourcePropType => {
  if (isDrink === null || isDrink === undefined) return unmarkedDrinkImage;

  const name = (levelName ?? '').trim();
  let breedKey: keyof typeof calendarDogImages = 'bichon';
  if (name.includes('코기')) breedKey = 'welshcorgi';
  else if (name.includes('시바')) breedKey = 'siba';
  else if (name.includes('푸들')) breedKey = 'poodle';

  return isDrink
    ? calendarDogImages[breedKey].drunk
    : calendarDogImages[breedKey].sober;
};

// ── 소셜(친구) 화면: 서버의 puppyType 값으로 견종을 고른다 ──

type Breed = keyof typeof puppyGifs; // 'bichon' | 'poodle' | 'shiba' | 'welshcorgi'

/**
 * puppyType enum 전체 목록이 확정되지 않아 값에 견종 이름이 들어 있는지로 판단하고,
 * 모르는 값이면 비숑으로 본다. (예: 'WELSH_CORGI'와 'WELSHCORGI' 모두 코기)
 */
const getBreedFromPuppyType = (puppyType: string | null | undefined): Breed => {
  const type = (puppyType ?? '').toUpperCase();
  if (type.includes('CORGI')) return 'welshcorgi';
  if (type.includes('SHIBA') || type.includes('SIBA')) return 'shiba';
  if (type.includes('POODLE')) return 'poodle';
  return 'bichon';
};

/** 친구 목록·받은 요청·받은 응원·차단 목록의 프로필 이미지. 캘린더의 sober(초록 배경) 이미지를 쓴다. */
export const getProfileDogImage = (
  puppyType: string | null | undefined,
): ImageSourcePropType => {
  const breed = getBreedFromPuppyType(puppyType);
  // 캘린더 이미지는 시바 키가 'siba'로 되어 있다.
  const calendarKey = breed === 'shiba' ? 'siba' : breed;
  return calendarDogImages[calendarKey].sober;
};

type ReactionState = 'normal' | 'angry' | 'heart';

export type GrowthKey = 'growth1' | 'growth2' | 'growth3';

export const getGrowthStage = (level: number): GrowthKey => {
  if (level >= 20) return 'growth3';
  if (level >= 10) return 'growth2';
  return 'growth1';
};

export type BreedKey = keyof typeof puppyGifs;

// 강아지 종 이름(puppyLevelName, ex. '눈송이 비숑')으로 견종 키를 판별한다. 해당 없으면 비숑.
export const getBreedKey = (levelName: string): BreedKey => {
  const name = (levelName ?? '').trim();
  if (name.includes('코기')) return 'welshcorgi';
  if (name.includes('시바')) return 'shiba';
  if (name.includes('푸들')) return 'poodle';
  return 'bichon';
};

export const getPuppyGifSource = (
  levelName: string,
  level: number,
  reaction: ReactionState = 'normal',
): ImageSourcePropType => {
  return puppyGifs[getBreedKey(levelName)][getGrowthStage(level)][reaction];
};

/** 친구 프로필 팝업의 강아지. 레벨에 따라 홈과 같은 진화 단계 gif를 보여준다. */
export const getFriendPuppyGifSource = (
  puppyType: string | null | undefined,
  level: number,
  reaction: ReactionState = 'normal',
): ImageSourcePropType => {
  const breed = getBreedFromPuppyType(puppyType);
  return puppyGifs[breed][getGrowthStage(level)][reaction];
};
