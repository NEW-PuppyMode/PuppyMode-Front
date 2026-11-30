import CheckCircleIcon from '@/assets/icons/friends/ic_check_circle.svg';
import CopyIcon from '@/assets/icons/friends/ic_copy.svg';
import ShareIcon from '@/assets/icons/friends/ic_share.svg';
import DefaultModal from '@/components/common/DefaultModal';
import { FRIEND_REQUEST_MESSAGES } from '@/constants/messages';
import { STORE_LINKS } from '@/constants/storeLinks';
import { useSendFriendRequestMutation } from '@/hooks/mutations/useSocialMutation';
import { useMyFriendCodeQuery } from '@/hooks/queries/useSocialQuery';
import { getApiErrorCode } from '@/services/handelErrors';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabKey = 'myCode' | 'enterCode';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** 요청 성공 시 안내 문구 (토스트로 띄운다) */
  onRequested: (message: string) => void;
}

/** 친구 코드는 숫자 4~8자리 */
const CODE_PATTERN = /^\d{4,8}$/;

const getErrorMessage = (error: unknown) => {
  const code = getApiErrorCode(error);
  const { errors, unknown } = FRIEND_REQUEST_MESSAGES;
  return code && code in errors ? errors[code as keyof typeof errors] : unknown;
};

/** 친구 추가 팝업: 내 코드(복사·공유) / 코드 입력(요청 보내기) */
export function AddFriendModal({ visible, onClose, onRequested }: Props) {
  const [tab, setTab] = useState<TabKey>('myCode');
  // 모달은 상태바 뒤까지 그려져서(statusBarTranslucent), 그대로 가운데 정렬하면 상태바까지
  // 포함한 화면의 가운데가 되어 살짝 올라가 보인다. 상태바 높이만큼 위를 비운다.
  const { top: statusBarHeight } = useSafeAreaInsets();

  // 열 때마다 내 코드 탭에서 시작한다.
  useEffect(() => {
    if (visible) setTab('myCode');
  }, [visible]);

  return (
    <DefaultModal
      animationType='none'
      visible={visible}
      setVisible={(next) => !next && onClose()}
    >
      {/* 키보드가 올라오면 팝업을 그만큼 위로 올린다. Android도 edge-to-edge라 창 크기가
          줄지 않으므로(adjustResize 미적용) iOS와 같이 padding 방식을 쓴다. */}
      <KeyboardAvoidingView
        behavior='padding'
        style={[styles.avoider, { paddingTop: statusBarHeight }]}
        pointerEvents='box-none'
      >
        <View style={styles.container}>
          <View style={styles.tabs}>
            <TabButton
              label='내 코드'
              selected={tab === 'myCode'}
              onPress={() => setTab('myCode')}
            />
            <TabButton
              label='코드 입력'
              selected={tab === 'enterCode'}
              onPress={() => setTab('enterCode')}
            />
          </View>

          {/* 탭을 바꾸면 각 탭이 새로 그려져 입력값·복사 상태가 초기화된다. */}
          {tab === 'myCode' ? (
            <MyCodeTab onClose={onClose} />
          ) : (
            <EnterCodeTab onClose={onClose} onRequested={onRequested} />
          )}
        </View>
      </KeyboardAvoidingView>
    </DefaultModal>
  );
}

function TabButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.tab}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole='tab'
      accessibilityState={{ selected }}
    >
      <Text style={[styles.tabLabel, selected && styles.tabLabelOn]}>
        {label}
      </Text>
      <View style={[styles.tabLine, selected && styles.tabLineOn]} />
    </TouchableOpacity>
  );
}

// ── 내 코드 ─────────────────────────────────────────────

function MyCodeTab({ onClose }: { onClose: () => void }) {
  const { data, isLoading, isError, refetch } = useMyFriendCodeQuery();
  const [copied, setCopied] = useState(false);
  const code = data?.code;

  const handleCopy = async () => {
    if (!code) return;
    await Clipboard.setStringAsync(code);
    setCopied(true);
  };

  // 초대 링크(앱 있으면 앱, 없으면 스토어)가 준비되기 전까지 스토어 링크를 함께 보낸다.
  const handleShare = () => {
    if (!code) return;
    Share.share({
      message: [
        '멍멍멍멍멍 같이 해요! 술자리 기록하면 강아지가 자라요 🐶',
        '',
        `친구 코드: ${code}`,
        '',
        `Android: ${STORE_LINKS.android}`,
        `iOS: ${STORE_LINKS.ios}`,
      ].join('\n'),
    });
  };

  return (
    <View style={styles.body}>
      <View style={styles.codeBox}>
        {isLoading ? (
          <ActivityIndicator color='#0FD380' style={styles.codeLoading} />
        ) : isError ? (
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={styles.codeRetry}>불러오지 못했어요 · 다시 시도</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.code} selectable>
            {code}
          </Text>
        )}
        <Text style={styles.codeCaption}>친구에게 공유해 보세요</Text>
      </View>

      <View style={styles.buttonGroup}>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.outline, copied && styles.outlineOn]}
            onPress={handleCopy}
            disabled={!code}
            activeOpacity={0.7}
          >
            {copied ? (
              <CheckCircleIcon width={16} height={16} />
            ) : (
              <View style={styles.icon16}>
                <CopyIcon width={11} height={11} />
              </View>
            )}
            <Text style={[styles.buttonLabel, styles.greenLabel]}>
              {copied ? '복사됨' : '복사'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.primary]}
            onPress={handleShare}
            disabled={!code}
            activeOpacity={0.7}
          >
            <ShareIcon width={16} height={16} />
            <Text style={[styles.buttonLabel, styles.lightLabel]}>공유</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.button, styles.gray]}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Text style={[styles.buttonLabel, styles.grayLabel]}>닫기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── 코드 입력 ───────────────────────────────────────────

function EnterCodeTab({
  onClose,
  onRequested,
}: {
  onClose: () => void;
  onRequested: (message: string) => void;
}) {
  const [input, setInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { mutate: sendRequest, isPending } = useSendFriendRequestMutation();

  // 에러를 보여주는 동안에는 같은 코드로 다시 보내지 않게 막는다. 고치면 다시 켜진다.
  const canSend = CODE_PATTERN.test(input) && !errorMessage && !isPending;

  const handleChange = (text: string) => {
    setInput(text.replace(/\D/g, '')); // 숫자만
    setErrorMessage(null);
  };

  const handleSend = () => {
    if (!canSend) return;
    sendRequest(input, {
      onSuccess: (result) => {
        onRequested(
          result.autoAccepted
            ? FRIEND_REQUEST_MESSAGES.autoAccepted
            : FRIEND_REQUEST_MESSAGES.success,
        );
        onClose();
      },
      onError: (error) => setErrorMessage(getErrorMessage(error)),
    });
  };

  return (
    <View style={styles.body}>
      {/* 입력칸은 위에 고정하고 에러 문구는 그 아래 빈 공간에 뜬다. 본문 높이(BODY_MIN_HEIGHT)
          안에 들어가므로 에러가 떠도 팝업 높이와 버튼 위치가 바뀌지 않는다. */}
      <View style={styles.inputArea}>
        <TextInput
          value={input}
          onChangeText={handleChange}
          placeholder='코드를 입력해주세요'
          placeholderTextColor='#868686'
          keyboardType='number-pad'
          maxLength={8}
          returnKeyType='done'
          onSubmitEditing={handleSend}
          style={[styles.input, errorMessage && styles.inputError]}
          accessibilityLabel='친구 코드'
        />
        {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.button, styles.gray]}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Text style={[styles.buttonLabel, styles.grayLabel]}>닫기</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, canSend ? styles.primary : styles.primaryOff]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.7}
          accessibilityState={{ disabled: !canSend }}
        >
          {isPending ? (
            <ActivityIndicator color='#F2FFF4' />
          ) : (
            <Text style={[styles.buttonLabel, styles.lightLabel]}>
              요청 보내기
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * 두 탭 본문의 최소 높이. 가장 긴 '내 코드' 탭 기준
 * (코드 상자 84 + 간격 20 + 버튼 두 줄 106). 탭을 바꾸거나 에러가 떠도 팝업 높이가 같다.
 * 높이를 완전히 고정하지 않는 건, 기기 글자 크기를 키웠을 때 내용이 잘리지 않게 하려는 것.
 */
const BODY_MIN_HEIGHT = 170;

const styles = StyleSheet.create({
  // 화면 전체를 채우고 가운데 정렬한다. 키보드가 올라오면 아래에 키보드 높이만큼 여백이
  // 생기므로, 팝업은 '키보드를 뺀 나머지 화면'의 가운데에 놓인다. (팝업 크기로만 잡으면
  // 키보드 바로 위에 붙는다) 빈 곳 터치는 box-none으로 뒤의 배경까지 전달돼 팝업이 닫힌다.
  avoider: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    width: 336,
    maxWidth: '90%',
    rowGap: 20,
    paddingTop: 20,
    paddingBottom: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  tabs: {
    flexDirection: 'row',
  },
  // 버튼은 항상 본문 맨 아래에 붙는다.
  body: {
    minHeight: BODY_MIN_HEIGHT,
    justifyContent: 'space-between',
    rowGap: 20,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    rowGap: 12,
  },
  tabLabel: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    color: '#C1C1C1',
  },
  tabLabelOn: {
    color: '#0FD380',
  },
  tabLine: {
    alignSelf: 'stretch',
    height: 2,
    backgroundColor: '#C1C1C1',
  },
  tabLineOn: {
    backgroundColor: '#0FD380',
  },
  codeBox: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 15,
    backgroundColor: '#FBFBFB',
  },
  codeCaption: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#868686',
  },
  code: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
    color: '#282828',
  },
  codeLoading: {
    height: 28,
  },
  codeRetry: {
    fontSize: 14,
    lineHeight: 28,
    fontWeight: '500',
    color: '#0FD380',
  },
  inputArea: {
    rowGap: 10,
    paddingTop: 16,
  },
  input: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: '#F8F8F8',
    fontSize: 13,
    fontWeight: '500',
    color: '#555555',
    textAlign: 'center',
  },
  inputError: {
    borderColor: '#FE877C',
    backgroundColor: '#FFF6F5',
  },
  errorText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#FE877C',
    textAlign: 'center',
  },
  buttonGroup: {
    rowGap: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    columnGap: 10,
  },
  button: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 4,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  outline: {
    borderColor: '#0FD380',
  },
  outlineOn: {
    backgroundColor: '#F2FFF4',
  },
  primary: {
    borderColor: '#0FD380',
    backgroundColor: '#0FD380',
  },
  primaryOff: {
    borderColor: '#CBF1D3',
    backgroundColor: '#CBF1D3',
  },
  gray: {
    backgroundColor: '#F1F1F1',
  },
  icon16: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
  },
  greenLabel: {
    color: '#0FD380',
  },
  lightLabel: {
    color: '#F2FFF4',
  },
  grayLabel: {
    color: '#868686',
  },
});
