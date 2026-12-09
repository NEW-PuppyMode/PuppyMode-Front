export const PUPPY_MESSAGES = {
  default: `주인님! ${'\n'} 제가 금주는 도와드려도 ${'\n'} 해야할 일을 도와드릴 순 없어요..`,
  archiveSuccess: `음주 기록 완료! ${'\n'} 오늘도 기록해 주셨네요 :) ${'\n'} 잘 하셨어요!`,
  archiveToday: `주인님! ${'\n'} 오늘 기록을 도와드릴게요! ${'\n'} 오늘은 술을 드셨나요?`,
  archiveYesterday: `주인님! ${'\n'} 어제 기록을 도와드릴게요! ${'\n'} 어제는 술을 드셨나요?`,
  makeGoal: `이번 달에 지키고 싶은 ${'\n'} 목표를 선택해주세요! ${'\n'} 어떤 목표를 세우실 거에요?`,
  makeNewGoal: `이번 달에 지키고 싶은 ${'\n'} 새로운 목표를 알려주세요! ${'\n'} 오늘부터 30일 동안 지킬 거에요!`,
  namingPuppy: `주인님! ${'\n'} 드디어 제게도 ${'\n'} 이름이 생기나 보네요...`,
  namingUser: `주인님! ${'\n'} 앞으로는 어떻게 불러드릴까요? ${'\n'} 너무 길지 않게 부탁해요.`,
};

export const SUCCESS_MESSAGES = {};

export const ERROR_MESSAGES = {};

// 친구 추가 팝업 - 코드 입력 결과
export const FRIEND_REQUEST_MESSAGES = {
  success: '친구 요청을 보냈어요',
  autoAccepted: '바로 친구가 됐어요',
  /** 에러 코드별 입력창 아래 문구. 목록에 없는 코드는 unknown을 쓴다. */
  errors: {
    FRIEND4041: '존재하지 않는 사용자예요. 코드를 다시 확인해주세요',
    FRIEND4001: '내 코드는 입력할 수 없어요',
    FRIEND4091: '이미 친구인 사용자예요',
    FRIEND4092: '이미 친구 요청을 보냈어요',
    FRIEND4291: '입력 횟수를 초과했어요. 잠시 후 다시 시도해주세요',
  },
  unknown: '요청을 보내지 못했어요. 잠시 후 다시 시도해주세요',
} as const;

// 친구 프로필 - 신고하기
export const REPORT_MESSAGES = {
  /** COMPLAINT4091: 같은 대상을 같은 사유로 다시 신고 (토스트) */
  duplicate: '이미 같은 사유로 신고했어요',
} as const;
