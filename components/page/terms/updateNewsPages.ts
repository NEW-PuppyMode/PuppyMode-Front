/* eslint-disable @typescript-eslint/no-require-imports */
import type { TutorialPage } from '@/components/page/tutorial/TutorialPopup';

/**
 * 기존 회원 업데이트 소식 3장 (Figma: 업데이트 소식 1/3 ~ 3/3).
 * 약관 재동의 후 TutorialPopup으로 넘겨 본다. (app/terms_update.tsx)
 * 이미지는 디자이너가 뽑은 PNG(888x660, 3x)다.
 */

/** Figma 이미지 높이 (폭 296 기준) */
export const UPDATE_NEWS_IMAGE_HEIGHT = 220;

export const UPDATE_NEWS_PAGES: TutorialPage[] = [
  {
    title: [
      [{ text: '친구와 함께하는' }],
      [{ text: '소셜 기능', accent: true }, { text: '이 생겼어요' }],
    ],
    description: '친구 코드로 친구를 추가하고\n서로의 강아지를 볼 수 있어요',
    image: require('@/assets/images/update_news/update_news_1.png'),
  },
  {
    title: [
      [{ text: '친구에게' }],
      [{ text: '응원', accent: true }, { text: '을 보낼 수 있어요' }],
    ],
    description: '술을 마신 친구에게\n한마디를 골라 보내보세요',
    image: require('@/assets/images/update_news/update_news_2.png'),
  },
  {
    title: [
      [{ text: '친구에게는' }],
      [{ text: '이 정보만 ', accent: true }, { text: '보여요' }],
    ],
    description: '내 이름, 멍뭉이 이름·종류·레벨,\n오늘·어제 술을 마셨는지',
    image: require('@/assets/images/update_news/update_news_3.png'),
  },
];
