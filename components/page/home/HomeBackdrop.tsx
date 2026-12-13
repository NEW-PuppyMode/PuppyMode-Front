/* eslint-disable @typescript-eslint/no-require-imports */
import CalendarVIcon from '@/assets/icons/home/ic_calendar_v.svg';
import MessageIcon from '@/assets/icons/home/ic_message.svg';
import { EvolvingPuppy } from '@/components/page/home/EvolvingPuppy';
import { IconButton } from '@/components/page/home/IconButton';
import { TopBar } from '@/components/page/home/TopBar';
import { ThemedView } from '@/components/ThemedView';
import type { IPuppyInfo } from '@/types/models/puppy';
import type { ReactNode } from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

// Figma Overlay/Dim (#00000073)
const DIM_COLOR = 'rgba(0, 0, 0, 0.45)';

/**
 * 홈 화면 그림 위에 딤을 깔고 가운데에 팝업(children)을 띄운다.
 * 튜토리얼(app/tutorial.tsx)과 약관 재동의(app/terms_update.tsx)가 같이 쓴다.
 *
 * 배경은 딤 아래에 깔리는 그림일 뿐이라 탭을 전부 막는다.
 * 팝업은 상태바·하단 내비게이션 바를 뺀 영역의 가운데에 둔다.
 */
export function HomeBackdrop({
  puppyInfo,
  children,
}: {
  puppyInfo: IPuppyInfo;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  const level = puppyInfo.puppyLevel ?? 0;
  const percent = puppyInfo.puppyLevelPercent ?? 0;
  const breedName = puppyInfo.puppyLevelName ?? ''; // 강아지 종 ex)눈송이 비숑
  const puppyName = puppyInfo.currentPuppyName ?? ''; // 강아지 이름

  return (
    <ImageBackground
      source={require('@/assets/images/home_background.png')}
      style={styles.fill}
      resizeMode='cover'
    >
      {/* ===== 배경: 홈 화면 ===== */}
      <SafeAreaView
        pointerEvents='none'
        style={styles.fill}
        className='flex flex-col justify-between items-center'
      >
        {/* SafeAreaView가 items-center라 w-full이 없으면 TopBar가 찌그러진다. */}
        <View className='w-full'>
          <TopBar level={level} puppyName={puppyName} percent={percent} />
        </View>

        <ThemedView className='flex-1 w-full h-full px-4 bg-transparent'>
          <ThemedView className='flex-1 w-full h-full flex-col justify-end bg-transparent'>
            <ThemedView className='justify-end w-full h-40 bg-transparent pb-4'>
              <ThemedView className='flex-col p-5 px-4 border border-gray-200 rounded-2xl bg-cream-200'>
                <ThemedView
                  className='flex-row justify-between bg-transparent'
                  style={{ columnGap: 8 }}
                >
                  <IconButton
                    icon={<MessageIcon width={24} height={24} />}
                    text='나한테 한마디만 해줘'
                  />
                  <IconButton
                    icon={<CalendarVIcon width={24} height={24} />}
                    text='음주 기록 할래!'
                  />
                </ThemedView>
              </ThemedView>
            </ThemedView>
          </ThemedView>
        </ThemedView>

        <View style={styles.gifLayer}>
          <EvolvingPuppy
            breedName={breedName}
            level={level}
            reaction='normal'
            evolveEvent={null}
            size={288}
          />
        </View>
      </SafeAreaView>

      {/* ===== 딤 + 팝업 ===== */}
      <View
        style={[
          styles.dim,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        {children}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fill: {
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
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: DIM_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
