/* eslint-disable @typescript-eslint/no-require-imports */
import { EvolvingPuppy } from '@/components/page/home/EvolvingPuppy';
import { HomeErrorView } from '@/components/page/home/HomeErrorView';
import { LevelUpBadge } from '@/components/page/home/LevelUpBadge';
import { PressablePuppy } from '@/components/page/home/PressablePuppy';
import { RecordBar, type RecordType } from '@/components/page/home/RecordBar';
import { SpeechBubble } from '@/components/page/home/SpeechBubble';
import { TopBar } from '@/components/page/home/TopBar';
import { UpdatePopupModal } from '@/components/page/home/UpdatePopupModal';
import { ThemedView } from '@/components/ThemedView';
import { PUPPY_MESSAGES } from '@/constants/messages';
import { useLevelUpDetector } from '@/hooks/home/useLevelUpDetector';
import { useAdvicePuppyMutation } from '@/hooks/mutations/useAdvicePuppyMutation';
import { useCreateDrinkHistoryMutation } from '@/hooks/mutations/useCreateDrinkHistoryMutation';
import { useIsRecordedQuery } from '@/hooks/queries/useIsRecordedQuery';
import { usePuppyInfoQuery } from '@/hooks/queries/usePuppyInfoQuery';
import { useSocialSummaryQuery } from '@/hooks/queries/useSocialQuery';
import { useVersionCheckQuery } from '@/hooks/queries/useVersionCheckQuery';
import { logEvent } from '@/utils/analytics';
import { consumePendingLanding } from '@/utils/pushLanding';
import { hideSplash } from '@/utils/splash';
import { router, useFocusEffect } from 'expo-router';
import { throttle } from 'lodash';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ImageBackground, Linking, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 3초 후 자동으로 사라지는 메시지 키 (그 외는 관련 UI가 닫힐 때까지 유지)
const TRANSIENT_MESSAGE_KEYS = ['default', 'archiveSuccess'] as const;

// 홈 강아지 GIF 크기 (클릭 효과선 오버레이도 같은 크기로 겹친다)
const PUPPY_SIZE = 288;

export default function HomeScreen() {
  const advicePuppyMutation = useAdvicePuppyMutation();
  const createDrinkHistoryMutation = useCreateDrinkHistoryMutation();

  const {
    data: puppyInfo,
    isLoading,
    isFetching,
    isError,
    errorUpdateCount,
    refetch,
  } = usePuppyInfoQuery();
  const { data: isRecorded } = useIsRecordedQuery();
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
    'default' | 'archiveToday' | 'archiveYesterday' | 'archiveSuccess'
  >('default');
  const [adviceMessage, setAdviceMessage] = useState<string>('');
  const [showMessage, setShowMessage] = useState(false);

  // 선택한 기록 날짜. 선택되면 버튼 위에 '술 마셨어 / 안 마셨어' 말풍선이 뜬다.
  const [recordType, setRecordType] = useState<RecordType | null>(null);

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

  // 어제/오늘 버튼: 누르면 해당 날짜 기록 선택, 같은 버튼을 다시 누르면 닫는다.
  const handleRecordTypePress = (type: RecordType) => {
    setAdviceMessage('');
    if (recordType === type) {
      setRecordType(null);
      setShowMessage(false);
      return;
    }
    setRecordType(type);
    setMessageKey(type === 'today' ? 'archiveToday' : 'archiveYesterday');
    setShowMessage(true);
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

  // 꺼져 있던 앱을 푸시 알림으로 열었으면 홈이 뜬 뒤 친구 화면으로 옮긴다. (utils/pushLanding.ts)
  // 목표 갱신 대상이면 갱신을 마치고 홈에 돌아왔을 때 옮긴다.
  useEffect(() => {
    if (isError || puppyInfo?.isGoal) consumePendingLanding();
  }, [isError, puppyInfo?.isGoal]);

  // 강아지 터치: 한마디(조언)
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
    setRecordType(null);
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

  useEffect(() => {
    if (!showMessage) return;

    // 조언/기록 완료/범용 멘트는 3초 후 자동으로 사라짐.
    // 음주 기록 선택(어제&오늘) 안내는 선택이 풀릴 때까지 유지.
    const isTransient =
      !!adviceMessage ||
      (TRANSIENT_MESSAGE_KEYS as readonly string[]).includes(messageKey);
    if (!isTransient) return;

    const timer = setTimeout(() => {
      setShowMessage(false);
      setMessageKey('default');
      setAdviceMessage('');
    }, 3000);
    return () => clearTimeout(timer);
  }, [showMessage, messageKey, adviceMessage]);

  const handleRecordDrinkHistory = async (didDrink: boolean) => {
    try {
      setMessageKey('archiveSuccess');
      setShowMessage(true);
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
                  {adviceMessage || PUPPY_MESSAGES[messageKey]}
                </SpeechBubble>
              </View>
            )}
          </View>

          {/* ===== 하단 컴포넌트 묶음 ===== */}
          <ThemedView className='flex-1 w-full h-full flex-col justify-end bg-transparent'>
            {/* ===== 하단: 술 섭취 유무 말풍선 + 어제/오늘 기록 버튼 ===== */}
            {/* Figma 오토레이아웃: 세로, 간격 16, 선택한 날짜 쪽으로 정렬. 하단 여백 24 */}
            <View
              style={[
                styles.bottomArea,
                {
                  alignItems:
                    recordType === 'yesterday' ? 'flex-start' : 'flex-end',
                },
              ]}
            >
              {recordType && (
                <View style={styles.choiceRow}>
                  <SpeechBubble
                    variant='user'
                    onPress={() => handleRecordDrinkHistory(true)}
                  >
                    술 마셨어!
                  </SpeechBubble>
                  <SpeechBubble
                    variant='user'
                    onPress={() => handleRecordDrinkHistory(false)}
                  >
                    술 안 마셨어!
                  </SpeechBubble>
                </View>
              )}

              <RecordBar
                selected={recordType}
                yesterdayDisabled={isRecorded?.yesterdayRecorded === true}
                todayDisabled={isRecorded?.todayRecorded === true}
                onPress={handleRecordTypePress}
              />
            </View>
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
  bottomArea: {
    width: '100%',
    rowGap: 16,
    paddingBottom: 24,
    zIndex: 10,
  },
  choiceRow: {
    flexDirection: 'row',
    columnGap: 8,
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
