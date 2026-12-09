/* eslint-disable @typescript-eslint/no-require-imports */
import CalendarTodayIcon from '@/assets/icons/home/ic_calendar_t.svg';
import CalendarVIcon from '@/assets/icons/home/ic_calendar_v.svg';
import CalendarYesterdayIcon from '@/assets/icons/home/ic_calendar_y.svg';
import SetGoalIcon from '@/assets/icons/home/ic_file.svg';
import PastGoalIcon from '@/assets/icons/home/ic_file_minus.svg';
import NewGoalIcon from '@/assets/icons/home/ic_file_plus.svg';
import PawIcon from '@/assets/icons/home/ic_footprint.svg';
import MessageIcon from '@/assets/icons/home/ic_message.svg';
import PersonIcon from '@/assets/icons/home/ic_person.svg';
import { TextInput } from '@/components/common/Inputs/TextInput';
import { ChoiceButton } from '@/components/page/home/ChoiceButton';
import { ControlButton } from '@/components/page/home/ControlButton';
import { EvolvingPuppy } from '@/components/page/home/EvolvingPuppy';
import { HomeErrorView } from '@/components/page/home/HomeErrorView';
import { IconButton } from '@/components/page/home/IconButton';
import { LevelUpBadge } from '@/components/page/home/LevelUpBadge';
import { PressablePuppy } from '@/components/page/home/PressablePuppy';
import { SpeechBubble } from '@/components/page/home/SpeechBubble';
import { TopBar } from '@/components/page/home/TopBar';
import { UpdatePopupModal } from '@/components/page/home/UpdatePopupModal';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { PUPPY_MESSAGES } from '@/constants/messages';
import { useLevelUpDetector } from '@/hooks/home/useLevelUpDetector';
import { useAdvicePuppyMutation } from '@/hooks/mutations/useAdvicePuppyMutation';
import { useCreateDrinkHistoryMutation } from '@/hooks/mutations/useCreateDrinkHistoryMutation';
import { useCreateGoalMutation } from '@/hooks/mutations/useCreateGoalMutation';
import { useRenamePuppyMutation } from '@/hooks/mutations/useRenamePuppyMutation';
import { useRenameUserMutation } from '@/hooks/mutations/useRenameUserMutation';
import { useIsRecordedQuery } from '@/hooks/queries/useIsRecordedQuery';
import { usePuppyInfoQuery } from '@/hooks/queries/usePuppyInfoQuery';
import { useRecentGoalQuery } from '@/hooks/queries/useRecentGoalQuery';
import { useSocialSummaryQuery } from '@/hooks/queries/useSocialQuery';
import { useVersionCheckQuery } from '@/hooks/queries/useVersionCheckQuery';
import { logEvent } from '@/utils/analytics';
import { maxDaysInMonth } from '@/utils/dateUtils';
import { hideSplash } from '@/utils/splash';
import { router, useFocusEffect } from 'expo-router';
import { throttle } from 'lodash';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  ImageBackground,
  Keyboard,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 3초 후 자동으로 사라지는 메시지 키 (그 외는 관련 UI가 닫힐 때까지 유지)
const TRANSIENT_MESSAGE_KEYS = ['default', 'archiveSuccess'] as const;

// 홈 강아지 GIF 크기 (클릭 효과선 오버레이도 같은 크기로 겹친다)
const PUPPY_SIZE = 288;

export default function HomeScreen() {
  const renamePuppyMutation = useRenamePuppyMutation();
  const renameUserMutation = useRenameUserMutation();
  const advicePuppyMutation = useAdvicePuppyMutation();
  const createDrinkHistoryMutation = useCreateDrinkHistoryMutation();
  const createGoalMutation = useCreateGoalMutation();

  const {
    data: puppyInfo,
    isLoading,
    isFetching,
    isError,
    errorUpdateCount,
    refetch,
  } = usePuppyInfoQuery();
  const { data: isRecorded } = useIsRecordedQuery();
  const { data: recentGoal } = useRecentGoalQuery();
  const { data: versionData } = useVersionCheckQuery();
  const { data: socialSummary, refetch: refetchSocialSummary } =
    useSocialSummaryQuery();

  // 친구 화면 등에서 돌아올 때 빨간 점을 최신으로 맞춘다. 홈은 스택 아래에 계속 떠 있어서
  // 다시 그려지지 않으므로, 화면에 다시 보일 때마다 직접 불러와야 한다.
  useFocusEffect(
    useCallback(() => {
      refetchSocialSummary();
    }, [refetchSocialSummary]),
  );

  // 레벨업 감지 (puppyLevel 변화를 추적)
  const levelUpEvent = useLevelUpDetector(puppyInfo?.puppyLevel);

  const [messageKey, setMessageKey] = useState<
    | 'default'
    | 'archiveToday'
    | 'archiveYesterday'
    | 'makeGoal'
    | 'makeNewGoal'
    | 'namingUser'
    | 'namingPuppy'
    | 'archiveSuccess'
  >('default');
  const [adviceMessage, setAdviceMessage] = useState<string>('');
  const [renameMessage, setRenameMessage] = useState<React.ReactNode>(null);
  const [showMessage, setShowMessage] = useState(false);

  const [showNameInput, setShowNameInput] = useState(false);
  const [inputType, setInputType] = useState<'dog' | 'user' | null>(null);
  const [dogName, setDogName] = useState('');
  const [userName, setUserName] = useState('');

  const [recordMode, setRecordMode] = useState(false);
  const [recordType, setRecordType] = useState<'yesterday' | 'today' | null>(
    null,
  );
  const [showGoalOptions, setShowGoalOptions] = useState(false);
  const [showGoalInput, setShowGoalInput] = useState(false);
  const [goalType, setGoalType] = useState<'same' | 'new' | null>(null);
  const [goalCount, setGoalCount] = useState(10);

  // 키보드용 상태 변수
  const [bottomPanelHeight, setBottomPanelHeight] = useState(0);
  const keyboardAnim = useRef(new Animated.Value(0)).current;

  const [showUpdatePopup, setShowUpdatePopup] = useState(false);

  const [reaction, setReaction] = useState<'normal' | 'angry' | 'heart'>(
    'normal',
  );
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!versionData) return;
    if (versionData.updateRequired || versionData.updateAvailable) {
      setShowUpdatePopup(true);
    }
  }, [versionData]);

  const handleNewGoalClick = () => {
    setShowMessage(true);
    setShowGoalInput(true);
    setGoalType('new');
    setMessageKey('makeNewGoal');
  };

  const handleDogNameButtonPress = () => {
    setShowMessage(true);
    setInputType('dog');
    setShowNameInput(true);
    setMessageKey('namingPuppy');
    setRenameMessage('');
    setAdviceMessage('');
  };

  const handleUserNameButtonPress = () => {
    setShowMessage(true);
    setInputType('user');
    setShowNameInput(true);
    setMessageKey('namingUser');
    setRenameMessage('');
    setAdviceMessage('');
  };

  const handleDrinkRecordPress = () => {
    const willOpen = !recordMode;
    setRecordMode(willOpen);
    setShowNameInput(false);
    setInputType(null);
    setRecordType(null);
    setAdviceMessage('');
    setRenameMessage('');
    if (willOpen) {
      // 기록 모드 진입: '음주 기록할래' 안내(default, 3초)
      setMessageKey('default');
      setShowMessage(true);
    } else {
      // 기록 모드 해제(버튼 비활성화): 말풍선 숨김
      setShowMessage(false);
    }
  };

  const handleCancel = () => {
    Keyboard.dismiss();
    setShowNameInput(false);
    setInputType(null);
    setRecordType(null);
    // 취소(버튼 비활성화): 안내 말풍선 숨김
    setShowMessage(false);
  };

  const handleShowGoalOptions = () => {
    setShowNameInput(false);
    setAdviceMessage('');
    setRenameMessage('');
    setShowGoalOptions((prev) => {
      const newState = !prev;
      if (newState) {
        // 목표 설정 진입: '목표를 선택해주세요' 안내(makeGoal, 유지)
        setMessageKey('makeGoal');
        setShowMessage(true);
      } else {
        // 목표 설정 닫기(버튼 비활성화): 말풍선 숨김
        setShowMessage(false);
      }
      setGoalType(null);
      setShowGoalInput(false);
      return newState;
    });
  };

  const DOG_NAME_MESSAGES = [
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text> 이라니 너무 마음에 들어요.</Text>
      </>
    ),
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text> 이라니 완전 감다살이네요.</Text>
      </>
    ),
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text>… 제게도 이제 이름이 생겼네요. 감사해요.</Text>
      </>
    ),
  ];

  const USER_NAME_MESSAGES = [
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text>이군요… 앞으로 쭉 기억할게요.</Text>
      </>
    ),
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text>… 이제야 제대로 부를 수 있겠네요.</Text>
      </>
    ),
    (name: string) => (
      <>
        <Text style={{ color: '#21D08A', fontWeight: 'bold' }}>{name}</Text>
        <Text>… 앞으로 더 소중히 부를게요.</Text>
      </>
    ),
  ];

  const handleRenameComplete = async () => {
    try {
      if (inputType === 'dog' && dogName.trim()) {
        await renamePuppyMutation.mutateAsync(dogName);
        logEvent('name_set', { target: 'dog', source: 'home' });
        setShowMessage(true);
        const randomIndex = Math.floor(
          Math.random() * DOG_NAME_MESSAGES.length,
        );
        setRenameMessage(DOG_NAME_MESSAGES[randomIndex](dogName));
        setDogName('');
        setShowNameInput(false);
        setInputType(null);
      } else if (inputType === 'user' && userName.trim()) {
        await renameUserMutation.mutateAsync(userName);
        logEvent('name_set', { target: 'user', source: 'home' });
        setShowMessage(true);
        const randomIndex = Math.floor(
          Math.random() * USER_NAME_MESSAGES.length,
        );
        setRenameMessage(USER_NAME_MESSAGES[randomIndex](userName));
        setUserName('');
        setShowNameInput(false);
        setInputType(null);
      }
    } catch (error) {
      console.log('Error: ', error);
    }
  };

  // 목표 갱신 라우팅 (한 번만 실행, 서버 응답 확정 후에만)
  //
  // 강아지 유형 검사·이름·최초 목표 설정의 미완료 판정은 app/index.tsx가 /auth/me로
  // 처리한다. 여기 남은 건 매월 돌아오는 목표 갱신뿐이다. /auth/me의
  // onboardingCompleted는 "최초" 목표 설정만 가리켜서 갱신을 잡아내지 못하는데,
  // isGoal은 홈이 어차피 받는 /main 데이터라 여기서 판정하면 요청이 늘지 않는다.
  const hasRedirectedRef = useRef(false);
  useEffect(() => {
    if (!puppyInfo || isFetching || hasRedirectedRef.current) return;

    if (!puppyInfo.isGoal) {
      hasRedirectedRef.current = true;
      router.replace('/goal');
    }
  }, [puppyInfo, isFetching]);

  // 앱 진입 시 홈 UI가 그려질 때까지 스플래시를 유지한다. (utils/splash.ts)
  // 목표 갱신 대상이면 갱신 화면이 대신 내린다.
  useEffect(() => {
    if (isError || puppyInfo?.isGoal) hideSplash();
  }, [isError, puppyInfo?.isGoal]);

  const _handleAdviceClick = async () => {
    try {
      const result = await advicePuppyMutation.mutateAsync();
      const advice = result.result.advice?.trim();
      if (advice) {
        setAdviceMessage(advice);
        // 빈 응답은 범용 멘트로 대체되므로 "조언을 받았다"고 보지 않는다.
        logEvent('dog_advice_received');
      } else {
        // 성공했지만 빈 응답: 범용 멘트(default)로 fallback
        setAdviceMessage('');
        setMessageKey('default');
      }
    } catch {
      // 실패: 범용 멘트(default)로 fallback
      setAdviceMessage('');
      setMessageKey('default');
    }
    setRenameMessage('');
    setShowGoalOptions(false);
    setRecordMode(false);
    setShowMessage(true);
  };

  const handleAdviceClick = useMemo(
    () =>
      throttle(_handleAdviceClick, 3000, {
        leading: true,
        trailing: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      (handleAdviceClick as any).cancel?.();
    };
  }, [handleAdviceClick]);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    };
  }, []);

  const level = puppyInfo?.puppyLevel ?? 0;
  const percent = puppyInfo?.puppyLevelPercent ?? 0;
  const breedName = puppyInfo?.puppyLevelName; // 강아지 종 ex)눈송이 비숑
  const puppyName = puppyInfo?.currentPuppyName; // 강아지 이름

  // const displayName = puppyInfo?.puppyLevelName
  //   ? puppyInfo.puppyLevelName
  //   : '눈송이 비숑';

  const currentValue = inputType === 'dog' ? dogName : userName;
  const currentSetValue = inputType === 'dog' ? setDogName : setUserName;
  const currentPlaceholder =
    inputType === 'dog' ? '이름을 입력해주세요.' : '이름을 입력해주세요.';

  useEffect(() => {
    if (!showMessage) return;

    // A그룹(조언/음주 기록/기록 완료/이름 등록 완료)만 3초 후 자동으로 사라짐.
    // B그룹(이름 짓기/목표 설정&새로운 목표 설정/음주 기록 선택-어제&오늘)은 관련 UI가 닫힐 때까지 유지.
    const isTransient =
      !!renameMessage ||
      !!adviceMessage ||
      (TRANSIENT_MESSAGE_KEYS as readonly string[]).includes(messageKey);
    if (!isTransient) return;

    const timer = setTimeout(() => {
      setShowMessage(false);
      setMessageKey('default');
      setAdviceMessage('');
      setRenameMessage('');
    }, 3000);
    return () => clearTimeout(timer);
  }, [showMessage, messageKey, renameMessage, adviceMessage]);

  const handleRecordDrinkHistory = async (didDrink: boolean) => {
    try {
      setMessageKey('archiveSuccess');
      setShowMessage(true);
      setRecordMode(false);
      setRecordType(null);

      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      setReaction(didDrink ? 'angry' : 'heart');
      reactionTimerRef.current = setTimeout(() => setReaction('normal'), 2000);

      const drinkDate = new Date();
      if (recordType === 'yesterday') {
        drinkDate.setDate(drinkDate.getDate() - 1);
      }
      const formattedDate = `${drinkDate.getFullYear()}-${String(drinkDate.getMonth() + 1).padStart(2, '0')}-${String(drinkDate.getDate()).padStart(2, '0')}`;

      await createDrinkHistoryMutation.mutateAsync({
        drinkDate: formattedDate,
        isDrink: didDrink,
        source: 'home',
        recordDay: recordType === 'yesterday' ? 'yesterday' : 'today',
      });
    } catch (error) {
      console.error('음주 기록 처리 중 오류 발생:', error);
    }
  };

  // 입력창 키보드 애니메이션
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      Animated.timing(keyboardAnim, {
        toValue: e.endCoordinates.height - bottomPanelHeight,
        duration: e.duration ?? 250,
        useNativeDriver: true,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: e.duration ?? 250,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [bottomPanelHeight, keyboardAnim]);

  // 보여줄 데이터가 없을 때만 에러 화면을 띄운다. 기록 후 재요청처럼 데이터가 이미
  // 있는 상태에서 실패하면(isError도 true가 된다) 기존 화면을 그대로 둔다.
  // 데이터 없이 다시 시도하면 React Query가 상태를 pending으로 되돌려 isError가
  // false가 되므로, 실패한 적이 있으면(errorUpdateCount) 재요청 중에도 에러 화면을 유지한다.
  const showError =
    !puppyInfo && (isError || (isFetching && errorUpdateCount > 0));
  if (showError) {
    return <HomeErrorView onRetry={() => refetch()} isRetrying={isFetching} />;
  }
  if (isLoading) {
    return null; // 추후 로딩 UI 추가
  }

  // 목표 갱신이 필요하면 홈 UI를 그리지 않고 리다이렉트를 기다린다.
  if (puppyInfo && !puppyInfo.isGoal) {
    return null;
  }

  // F3 검색용(임시, 차후 삭제)
  // 01(TopBar), 02(동기부여), 03(강아지), 04(하단 컴포넌트)
  return (
    <ImageBackground
      source={require('../assets/images/home_background.png')}
      style={styles.background}
      resizeMode='cover'
    >
      <SafeAreaView
        style={styles.background}
        className='flex flex-col justify-between items-center'
      >
        {/* ===== 실제 UI 레이어 ===== */}
        <TopBar
          level={level}
          puppyName={puppyName ?? ''}
          percent={percent}
          levelUpEvent={levelUpEvent}
          hasFriendBadge={socialSummary?.hasBadge ?? false}
        />

        <ThemedView className='flex-1 w-full h-full px-4 bg-transparent'>
          {/* ===== 동기부여 메시지 ===== */}
          <View className='justify-center pt-4 h-20 bg-transparent'>
            {showMessage && (
              <View className='absolute top-0 w-full'>
                <SpeechBubble>
                  {renameMessage || adviceMessage || PUPPY_MESSAGES[messageKey]}
                </SpeechBubble>
              </View>
            )}
          </View>

          {/* ===== 하단 컴포넌트 묶음 ===== */}
          {/* shadow-lg */}
          <ThemedView className='flex-1 w-full h-full flex-col justify-end bg-transparent'>
            {/* ===== 키보드 - 이름 설정 입력창 ===== */}
            {showNameInput && (
              <Animated.View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: bottomPanelHeight + 12,
                  zIndex: 10,
                  transform: [
                    {
                      translateY: Animated.multiply(keyboardAnim, -1),
                    },
                  ],
                }}
              >
                <ThemedView className='p-0 mb-6 bg-transparent rounded-xl justify-end'>
                  <ThemedView className='flex-row justify-between mb-2 bg-transparent'>
                    <ChoiceButton label='취소' onPress={handleCancel} />
                    <ChoiceButton
                      label='작성 완료'
                      variant={currentValue.trim() ? 'primary' : 'ghost'}
                      onPress={handleRenameComplete}
                    />
                  </ThemedView>

                  <TextInput
                    placeholder={currentPlaceholder}
                    value={currentValue}
                    onChangeText={currentSetValue}
                    autoFocus={true}
                  />
                </ThemedView>
              </Animated.View>
            )}

            {/* ===== 음주 기록 - 술 섭취 유무 ===== */}
            {recordMode && recordType && (
              <ThemedView
                className='bg-transparent rounded-xl pb-3'
                style={{
                  width: '100%',
                  zIndex: 10,
                }}
              >
                <ThemedView
                  className='flex-row mb-2 bg-transparent'
                  style={{
                    justifyContent:
                      recordType === 'yesterday' ? 'flex-start' : 'flex-end',
                  }}
                >
                  <SpeechBubble
                    variant='user'
                    onPress={() => handleRecordDrinkHistory(true)}
                  >
                    술 마셨어!
                  </SpeechBubble>
                  <ThemedView className='w-[10px] bg-transparent' />
                  <SpeechBubble
                    variant='user'
                    onPress={() => handleRecordDrinkHistory(false)}
                  >
                    술 안 마셨어!
                  </SpeechBubble>
                </ThemedView>
              </ThemedView>
            )}

            {/* ===== 술 목표 설정 ===== */}
            {showGoalOptions && showGoalInput && (
              <ThemedView
                className='mb-16 bg-transparent rounded-xl'
                style={{
                  width: '100%',
                  zIndex: 10,
                }}
              >
                <ThemedView className='flex-row items-center justify-between bg-transparent'>
                  <ChoiceButton
                    label='취소'
                    onPress={() => {
                      setShowGoalInput(false);
                      setShowGoalOptions(false);
                      setGoalCount(10);
                      // 목표 설정 취소(버튼 비활성화): 안내 말풍선 숨김
                      setShowMessage(false);
                    }}
                    style={{
                      opacity: 0.9,
                    }}
                  />

                  <ThemedView className='flex-row items-center justify-between bg-transparent'>
                    <ControlButton
                      label='-'
                      onPress={() => setGoalCount((n) => Math.max(1, n - 1))}
                      style={{
                        opacity: 0.9,
                      }}
                    />

                    <ThemedView className='px-5 py-3 mx-1 bg-green-100 shadow-sm rounded-2xl'>
                      <ThemedText
                        style={{
                          color: '#21D08A',
                          fontWeight: '600',
                          fontSize: 16,
                        }}
                        className='text-green-500'
                      >
                        {goalCount}번
                      </ThemedText>
                    </ThemedView>

                    <ControlButton
                      label='+'
                      onPress={() =>
                        setGoalCount((n) => Math.min(maxDaysInMonth, n + 1))
                      }
                      style={{
                        opacity: 0.9,
                      }}
                    />
                  </ThemedView>

                  <ChoiceButton
                    label='작성 완료'
                    variant='primary'
                    onPress={async () => {
                      await createGoalMutation.mutateAsync({
                        goal: goalCount,
                        isNew: true,
                        entryPoint: 'home',
                      });
                      setShowGoalInput(false);
                      setShowGoalOptions(false);
                      setGoalCount(0);
                      // 목표 설정 완료(다음 단계): 안내 말풍선 숨김
                      setShowMessage(false);
                    }}
                    style={{
                      opacity: 0.7,
                    }}
                  />
                </ThemedView>
              </ThemedView>
            )}

            {/* ===== 하단 컴포넌트 버튼 ===== */}
            <ThemedView className='justify-end w-full h-40 bg-transparent pb-4'>
              <ThemedView
                className='flex-col p-5 px-4 border border-gray-200 rounded-2xl bg-cream-200'
                onLayout={(e) => {
                  setBottomPanelHeight(e.nativeEvent.layout.height);
                }}
              >
                <ThemedView className='flex-row justify-between bg-transparent'>
                  {showGoalOptions ? (
                    <View
                      className='flex-row justify-between flex-1 mb-4 bg-transparent'
                      style={{ columnGap: 8 }}
                    >
                      <IconButton
                        icon={<PastGoalIcon width={24} height={24} />}
                        text='지난 달이랑 똑같아!'
                        variant={goalType === 'same' ? 'primary' : 'lightgreen'}
                        onPress={async () => {
                          setGoalType('same');
                          setShowGoalInput(false);
                          setShowGoalOptions(false);
                          // 목표 설정 완료(다음 단계): 안내 말풍선 숨김
                          setShowMessage(false);

                          await createGoalMutation.mutateAsync({
                            goal: 0,
                            isNew: false,
                            entryPoint: 'home',
                          });
                        }}
                        disabled={!recentGoal}
                      />
                      <IconButton
                        icon={<NewGoalIcon width={24} height={24} />}
                        text='새로운 목표로 가자!'
                        variant={goalType === 'new' ? 'primary' : 'lightgreen'}
                        onPress={handleNewGoalClick}
                      />
                    </View>
                  ) : !recordMode &&
                    !(puppyInfo?.isPuppyName && puppyInfo?.isMyName) ? (
                    <View
                      className='flex-row justify-between flex-1 mb-4 bg-transparent'
                      style={{ columnGap: 8 }}
                    >
                      <IconButton
                        icon={<PawIcon width={24} height={24} />}
                        text='강아지 이름 지어주기'
                        variant={inputType === 'dog' ? 'primary' : 'ghost'}
                        onPress={handleDogNameButtonPress}
                        disabled={puppyInfo?.isPuppyName === true}
                      />
                      <IconButton
                        icon={<PersonIcon width={24} height={24} />}
                        text='내 이름 알려주기'
                        variant={inputType === 'user' ? 'primary' : 'ghost'}
                        onPress={handleUserNameButtonPress}
                        disabled={puppyInfo?.isMyName === true}
                      />
                    </View>
                  ) : recordMode ? (
                    <View
                      className='flex-row justify-between flex-1 mb-4 bg-transparent'
                      style={{ columnGap: 8 }}
                    >
                      <IconButton
                        icon={<CalendarYesterdayIcon width={24} height={24} />}
                        text='어제 거 기록할래!'
                        variant={
                          recordType === 'yesterday' ? 'primary' : 'lightgreen'
                        }
                        onPress={() => {
                          setRecordType('yesterday');
                          setMessageKey('archiveYesterday');
                          setShowMessage(true);
                        }}
                        disabled={
                          isRecorded && isRecorded.yesterdayRecorded === true
                        }
                      />
                      <IconButton
                        icon={<CalendarTodayIcon width={24} height={24} />}
                        text='오늘 기록할래!'
                        variant={
                          recordType === 'today' ? 'primary' : 'lightgreen'
                        }
                        onPress={() => {
                          setRecordType('today');
                          setMessageKey('archiveToday');
                          setShowMessage(true);
                        }}
                        disabled={
                          isRecorded && isRecorded.todayRecorded === true
                        }
                      />
                    </View>
                  ) : null}
                </ThemedView>

                <ThemedView
                  className='flex-row justify-between bg-transparent'
                  style={{ columnGap: 8 }}
                >
                  <IconButton
                    icon={<MessageIcon width={24} height={24} />}
                    text='나한테 한마디만 해줘'
                    onPress={handleAdviceClick}
                  />

                  {puppyInfo?.isGoal === false ? (
                    <IconButton
                      icon={<SetGoalIcon width={24} height={24} />}
                      text='목표 설정하기'
                      variant={showGoalOptions ? 'primary' : 'ghost'}
                      onPress={handleShowGoalOptions}
                    />
                  ) : (
                    <IconButton
                      icon={<CalendarVIcon width={24} height={24} />}
                      text='음주 기록 할래!'
                      variant={recordMode ? 'primary' : 'ghost'}
                      onPress={handleDrinkRecordPress}
                    />
                  )}
                </ThemedView>
              </ThemedView>
            </ThemedView>
          </ThemedView>
        </ThemedView>

        {/* ===== 업데이트 팝업 모달 ===== */}
        <UpdatePopupModal
          visible={showUpdatePopup}
          updateRequired={versionData?.updateRequired ?? false}
          onLater={() => setShowUpdatePopup(false)}
          onUpdate={() => {
            if (versionData?.updateUrl) {
              Linking.openURL(versionData.updateUrl);
            }
            setShowUpdatePopup(false);
          }}
        />

        {/* ===== 강아지 Gif 레이어 (외형 변화 + 반짝이 연출 포함) ===== */}
        {/* box-none: 강아지 영역만 터치를 받고, 나머지 빈 영역은 하단 버튼으로 터치를 통과시킨다. */}
        <View pointerEvents='box-none' style={styles.gifLayer}>
          <PressablePuppy
            onPress={handleAdviceClick}
            size={PUPPY_SIZE}
            breedName={breedName ?? ''}
            level={level}
          >
            <EvolvingPuppy
              breedName={breedName ?? ''}
              level={level}
              reaction={reaction}
              evolveEvent={levelUpEvent}
              size={PUPPY_SIZE}
            />
          </PressablePuppy>
        </View>

        {/* ===== 레벨업 배지(LEVEL UP!) 오버레이 ===== */}
        <LevelUpBadge trigger={levelUpEvent?.id ?? 0} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gifLayer: {
    position: 'absolute',
    top: '12%',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});
