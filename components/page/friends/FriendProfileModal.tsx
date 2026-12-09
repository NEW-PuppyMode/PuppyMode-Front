import BlockLightIcon from '@/assets/icons/friends/ic_block_light.svg';
import CheckLightIcon from '@/assets/icons/friends/ic_check_light.svg';
import ReportLightIcon from '@/assets/icons/friends/ic_report_light.svg';
import UserMinusLightIcon from '@/assets/icons/friends/ic_user_minus_light.svg';
import { NoticeCard } from '@/components/page/friends/NoticeCard';
import { ProfileCard } from '@/components/page/friends/ProfileCard';
import { ChoiceList, type Choice } from '@/components/page/friends/ChoiceList';
import { SocialModal } from '@/components/page/friends/SocialModal';
import { Toast } from '@/components/page/friends/Toast';
import { REPORT_MESSAGES } from '@/constants/messages';
import {
  useBlockUserMutation,
  useDeleteFriendMutation,
  useRejectFriendRequestMutation,
  useSendComplaintMutation,
} from '@/hooks/mutations/useSocialMutation';
import { getApiErrorCode } from '@/services/handelErrors';
import type {
  ComplaintReason,
  Friend,
  ReceivedFriendRequest,
} from '@/types/models/social';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

/** 신고 사유와 화면 문구 (API 문서의 reason 값 순서) */
const REPORT_REASONS: Choice<ComplaintReason>[] = [
  { value: 'INAPPROPRIATE_NICKNAME', label: '부적절한 닉네임' },
  { value: 'INAPPROPRIATE_PUPPY_NAME', label: '부적절한 강아지 이름' },
  { value: 'ABUSE_HARASSMENT', label: '욕설 또는 괴롭힘' },
  { value: 'SPAM_AD', label: '스팸 또는 광고' },
  { value: 'OTHER', label: '기타' },
];

/**
 * 팝업 단계
 * - profile: 프로필 (⋯ → 친구 삭제 / 차단하기 / 신고하기. 받은 요청은 신고하기만)
 * - deleteConfirm: 친구 삭제 확인 → 삭제하기 → 팝업을 닫고 친구 화면에 토스트
 * - blockConfirm: 차단 확인 → 차단하기 → blockDone
 * - report: 신고 사유 선택 → 신고하기 → reportDone
 * - reportDone: 신고 접수
 *     친구: 차단 유도 → 차단하기(확인 없이 바로 차단) → blockDone
 *     받은 요청: 요청은 자동으로 거절하고, 차단할 수 없어 접수 안내만 → 확인
 * - blockDone: 차단 완료 → 확인
 * 삭제 확인·차단 확인·신고 사유 선택에서 '닫기'(뒤로가기·바깥 누르기 포함)는 아무것도 하지 않고
 * 그만둔 것이라 프로필로 돌아간다. 그 밖의 단계는 팝업을 닫고 친구 목록으로 돌아간다.
 */
type Step =
  | 'profile'
  | 'deleteConfirm'
  | 'blockConfirm'
  | 'report'
  | 'reportDone'
  | 'blockDone';

/** 프로필을 볼 대상: 내 친구 또는 나에게 친구 요청을 보낸 사람 */
export type ProfileTarget =
  | { kind: 'friend'; friend: Friend }
  | { kind: 'request'; request: ReceivedFriendRequest };

interface Props {
  /** null이면 팝업이 닫힌다. */
  target: ProfileTarget | null;
  onClose: () => void;
  /** 친구를 삭제했을 때. 팝업은 닫히므로 안내(토스트)는 친구 화면이 띄운다. */
  onFriendDeleted?: () => void;
}

/**
 * 프로필 팝업과 이어지는 차단·신고 흐름.
 * 받은 요청은 아직 친구가 아니라서 프로필 API(친구만 조회)와 차단 API(친구만 가능)를 쓰지 않고,
 * 음주 문구도 보여주지 않는다. (요청 데이터에 없고, 친구가 아닌 사람에게 보여줄 정보도 아니다)
 * 팝업을 닫고 새로 여는 대신 팝업 하나에서 내용만 단계별로 바꾼다.
 * (iOS는 모달이 닫히는 도중에 다른 모달을 열면 새 모달이 뜨지 않을 수 있다)
 */
export function FriendProfileModal({
  target,
  onClose,
  onFriendDeleted,
}: Props) {
  // 닫히는 동안 target이 null이어도 내용이 비지 않도록 마지막 값을 쓴다.
  // 차단하면 친구 목록에서 빠지지만, 완료 팝업까지는 이 값으로 계속 보여준다.
  const lastTargetRef = useRef<ProfileTarget | null>(null);
  if (target) lastTargetRef.current = target;
  const shownTarget = lastTargetRef.current;

  const [step, setStep] = useState<Step>('profile');
  const [reason, setReason] = useState<ComplaintReason | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hideToast = useCallback(() => setToastMessage(null), []);

  const { mutate: deleteFriend, isPending: isDeleting } =
    useDeleteFriendMutation();
  const { mutate: blockUser, isPending: isBlocking } = useBlockUserMutation();
  const { mutate: sendComplaint, isPending: isReporting } =
    useSendComplaintMutation();
  const { mutate: rejectRequest } = useRejectFriendRequestMutation();

  // 팝업을 열 때마다 프로필부터, 사유 선택 없이 시작한다.
  useEffect(() => {
    if (target) {
      setStep('profile');
      setReason(null);
      setToastMessage(null);
    }
  }, [target]);

  if (!shownTarget) return null;

  const isFriend = shownTarget.kind === 'friend';
  const shown =
    shownTarget.kind === 'friend' ? shownTarget.friend : shownTarget.request;
  const name = shown.username;

  // 목록에서는 바로 빠지고(낙관적 업데이트), 서버가 성공을 응답하면 팝업을 닫고 알린다.
  // 실패하면 목록이 되돌아오고 팝업은 확인 단계에 그대로 남는다.
  const remove = () => {
    deleteFriend(shown.userId, {
      onSuccess: () => {
        onClose();
        onFriendDeleted?.();
      },
      onError: () =>
        Alert.alert('친구를 삭제하지 못했어요', '잠시 후 다시 시도해주세요.'),
    });
  };

  // 목록에서는 바로 빠지고(낙관적 업데이트), 완료 팝업은 서버가 성공을 응답한 뒤에 띄운다.
  const block = () => {
    blockUser(shown.userId, {
      onSuccess: () => setStep('blockDone'),
      onError: () =>
        Alert.alert('차단하지 못했어요', '잠시 후 다시 시도해주세요.'),
    });
  };

  // 기타(OTHER)도 직접 입력 칸이 없어 detail은 null로 보낸다.
  const report = () => {
    if (!reason) return;
    sendComplaint(
      { userId: shown.userId, reason, detail: null },
      {
        onSuccess: () => {
          // 받은 요청이면 신고와 함께 요청을 거절한다. 목록에서는 바로 빠진다(낙관적 업데이트).
          // 거절이 실패하면 요청이 목록에 돌아올 뿐이고 신고는 이미 접수됐으니 따로 알리지 않는다.
          if (shownTarget.kind === 'request') {
            rejectRequest(shownTarget.request.requestId);
          }
          setStep('reportDone');
        },
        onError: (error) => {
          if (getApiErrorCode(error) === 'COMPLAINT4091') {
            setToastMessage(REPORT_MESSAGES.duplicate);
          } else {
            Alert.alert('신고하지 못했어요', '잠시 후 다시 시도해주세요.');
          }
        },
      },
    );
  };

  // 삭제·차단·신고를 그만두면 프로필로. 다시 신고하기를 눌렀을 때 사유가 남아 있지 않게 비운다.
  const backToProfile = () => {
    setStep('profile');
    setReason(null);
  };
  const isCancelableStep =
    step === 'deleteConfirm' || step === 'blockConfirm' || step === 'report';
  // 뒤로가기·바깥 누르기도 '닫기' 버튼과 같게 동작한다.
  const dismiss = isCancelableStep ? backToProfile : onClose;

  const close = { label: '닫기', onPress: onClose };
  const cancel = { label: '닫기', onPress: backToProfile };

  return (
    <SocialModal visible={target !== null} onClose={dismiss}>
      {step === 'profile' && (
        <ProfileCard
          user={shown}
          fetchLatest={isFriend}
          onClose={onClose}
          onReport={() => setStep('report')}
          onDelete={isFriend ? () => setStep('deleteConfirm') : undefined}
          onBlock={isFriend ? () => setStep('blockConfirm') : undefined}
        />
      )}

      {step === 'deleteConfirm' && (
        <NoticeCard
          tone='red'
          icon={<UserMinusLightIcon width={24} height={24} />}
          title={`${name} 님을 친구에서 삭제할까요?`}
          description='삭제해도 상대방에게 알림은 가지 않아요'
          secondary={cancel}
          primary={{ label: '삭제하기', onPress: remove, loading: isDeleting }}
        />
      )}

      {step === 'blockConfirm' && (
        <NoticeCard
          tone='red'
          icon={<BlockLightIcon width={24} height={24} />}
          title={`${name} 님을 차단할까요?`}
          description={
            '차단하면 친구 목록에서 사라지고\n서로의 활동을 볼 수 없어요'
          }
          secondary={cancel}
          primary={{ label: '차단하기', onPress: block, loading: isBlocking }}
        />
      )}

      {step === 'report' && (
        <NoticeCard
          tone='red'
          icon={<ReportLightIcon width={24} height={24} />}
          title={`${name} 님을 신고할게요`}
          description='신고 사유를 알려주세요'
          secondary={cancel}
          primary={{
            label: '신고하기',
            onPress: report,
            loading: isReporting,
            disabled: reason === null,
          }}
        >
          <ChoiceList
            options={REPORT_REASONS}
            selected={reason}
            onSelect={setReason}
          />
        </NoticeCard>
      )}

      {step === 'reportDone' && isFriend && (
        <NoticeCard
          tone='red'
          icon={<ReportLightIcon width={24} height={24} />}
          title='신고가 접수됐어요'
          description={`7일 이내에 확인 후 조치할게요\n${name} 님을 차단할까요?`}
          secondary={close}
          primary={{ label: '차단하기', onPress: block, loading: isBlocking }}
        />
      )}

      {/* 받은 요청: 차단할 수 없으니 차단 완료 팝업과 같은 모양으로 접수 안내만 */}
      {step === 'reportDone' && !isFriend && (
        <NoticeCard
          tone='green'
          icon={<CheckLightIcon width={24} height={24} />}
          title='신고가 접수됐어요'
          description='7일 이내에 확인 후 조치할게요'
          primary={{ label: '확인', onPress: onClose }}
        />
      )}

      {step === 'blockDone' && (
        <NoticeCard
          tone='green'
          icon={<CheckLightIcon width={24} height={24} />}
          title='차단했어요'
          description={'친구 목록에서 사라지고\n서로의 활동을 볼 수 없어요'}
          primary={{ label: '확인', onPress: onClose }}
        />
      )}

      {/* 같은 사유 재신고 안내. 팝업 위에 떠야 해서 팝업 안에 둔다. */}
      <Toast message={toastMessage} onHide={hideToast} />
    </SocialModal>
  );
}
