import BlockLightIcon from '@/assets/icons/friends/ic_block_light.svg';
import CheckLightIcon from '@/assets/icons/friends/ic_check_light.svg';
import ReportLightIcon from '@/assets/icons/friends/ic_report_light.svg';
import { NoticeCard } from '@/components/page/friends/NoticeCard';
import { ProfileCard } from '@/components/page/friends/ProfileCard';
import { ReportReasonList } from '@/components/page/friends/ReportReasonList';
import { SocialModal } from '@/components/page/friends/SocialModal';
import { Toast } from '@/components/page/friends/Toast';
import { REPORT_MESSAGES } from '@/constants/messages';
import {
  useBlockUserMutation,
  useSendComplaintMutation,
} from '@/hooks/mutations/useSocialMutation';
import { getApiErrorCode } from '@/services/handelErrors';
import type { ComplaintReason, Friend } from '@/types/models/social';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

/**
 * 팝업 단계
 * - profile: 친구 프로필 (⋯ → 차단하기 / 신고하기)
 * - blockConfirm: 차단 확인 → 차단하기 → blockDone
 * - report: 신고 사유 선택 → 신고하기 → reportDone
 * - reportDone: 신고 접수 + 차단 유도 → 차단하기(확인 없이 바로 차단) → blockDone
 * - blockDone: 차단 완료 → 확인
 * 차단 확인·신고 사유 선택에서 '닫기'(뒤로가기·바깥 누르기 포함)는 아무것도 하지 않고
 * 그만둔 것이라 프로필로 돌아간다. 그 밖의 단계는 팝업을 닫고 친구 목록으로 돌아간다.
 */
type Step = 'profile' | 'blockConfirm' | 'report' | 'reportDone' | 'blockDone';

interface Props {
  /** 프로필을 볼 친구. null이면 팝업이 닫힌다. */
  friend: Friend | null;
  onClose: () => void;
}

/**
 * 친구 프로필 팝업과 이어지는 차단·신고 흐름.
 * 팝업을 닫고 새로 여는 대신 팝업 하나에서 내용만 단계별로 바꾼다.
 * (iOS는 모달이 닫히는 도중에 다른 모달을 열면 새 모달이 뜨지 않을 수 있다)
 */
export function FriendProfileModal({ friend, onClose }: Props) {
  // 닫히는 동안 friend가 null이어도 내용이 비지 않도록 마지막 값을 쓴다.
  // 차단하면 친구 목록에서 빠지지만, 완료 팝업까지는 이 값으로 계속 보여준다.
  const lastFriendRef = useRef<Friend | null>(null);
  if (friend) lastFriendRef.current = friend;
  const shown = lastFriendRef.current;

  const [step, setStep] = useState<Step>('profile');
  const [reason, setReason] = useState<ComplaintReason | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hideToast = useCallback(() => setToastMessage(null), []);

  const { mutate: blockUser, isPending: isBlocking } = useBlockUserMutation();
  const { mutate: sendComplaint, isPending: isReporting } =
    useSendComplaintMutation();

  // 팝업을 열 때마다 프로필부터, 사유 선택 없이 시작한다.
  useEffect(() => {
    if (friend) {
      setStep('profile');
      setReason(null);
      setToastMessage(null);
    }
  }, [friend]);

  if (!shown) return null;

  const name = shown.username;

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
        onSuccess: () => setStep('reportDone'),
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

  // 차단·신고를 그만두면 프로필로. 다시 신고하기를 눌렀을 때 사유가 남아 있지 않게 비운다.
  const backToProfile = () => {
    setStep('profile');
    setReason(null);
  };
  const isCancelableStep = step === 'blockConfirm' || step === 'report';
  // 뒤로가기·바깥 누르기도 '닫기' 버튼과 같게 동작한다.
  const dismiss = isCancelableStep ? backToProfile : onClose;

  const close = { label: '닫기', onPress: onClose };
  const cancel = { label: '닫기', onPress: backToProfile };

  return (
    <SocialModal visible={friend !== null} onClose={dismiss}>
      {step === 'profile' && (
        <ProfileCard
          friend={shown}
          onClose={onClose}
          onBlock={() => setStep('blockConfirm')}
          onReport={() => setStep('report')}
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
          primaryDisabledColor='#FFC7C7'
        >
          <ReportReasonList selected={reason} onSelect={setReason} />
        </NoticeCard>
      )}

      {step === 'reportDone' && (
        <NoticeCard
          tone='red'
          icon={<ReportLightIcon width={24} height={24} />}
          title='신고가 접수됐어요'
          description={`7일 이내에 확인 후 조치할게요\n${name} 님을 차단할까요?`}
          secondary={close}
          primary={{ label: '차단하기', onPress: block, loading: isBlocking }}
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
