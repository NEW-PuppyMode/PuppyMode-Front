import type { DrinkStatus } from '@/types/models/social';
import { withSubjectParticle } from '@/utils/korean';

/**
 * 친구 음주 문구. 기록이 없으면(NONE) null — 문구를 표시하지 않는다.
 * username을 주면 앞에 붙인다. (강아지가 아니라 사용자가 마신 것이므로 사용자 이름)
 * - 친구 목록: 바로 위에 이름이 있어서 이름 없이 → '오늘 한 잔 했어요'
 * - 프로필 팝업: 이름을 넣어서 → '박쫑쫑이가 오늘 한 잔 했어요'
 */
export const getDrinkText = (status: DrinkStatus, username?: string) => {
  const subject = username ? `${withSubjectParticle(username)} ` : '';
  switch (status) {
    case 'DRANK_TODAY':
      return `${subject}오늘 한 잔 했어요`;
    case 'DRANK_YESTERDAY':
      return `${subject}어제 한 잔 했어요`;
    case 'NOT_DRANK':
      return `${subject}오늘은 술을 안 마셨어요`;
    case 'NOT_DRANK_YESTERDAY':
      return `${subject}어제는 술을 안 마셨어요`;
    default:
      // NONE, 그리고 앱이 모르는 새 값은 문구를 표시하지 않는다.
      return null;
  }
};

/** 마셨으면 초록, 안 마셨으면 회색 */
export const getDrinkTextColor = (status: DrinkStatus) =>
  status === 'DRANK_TODAY' || status === 'DRANK_YESTERDAY'
    ? '#0FD380'
    : '#868686';
