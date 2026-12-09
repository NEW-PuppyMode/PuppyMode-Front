import DefaultModal from '@/components/common/DefaultModal';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface RenameModalProps {
  visible: boolean;
  setVisible: (visible: boolean) => void;
  /** 모달 제목. e.g. '이름 수정' */
  title: string;
  /** 제목 아래 안내 문구. e.g. '친구들에게 보여질 이름이에요' */
  description: string;
  /** 모달을 열 때 입력창에 채워둘 현재 이름 */
  initialValue?: string;
  placeholder?: string;
  maxLength?: number;
  onSave: (value: string) => void;
  isPending?: boolean;
}

/**
 * 키보드 이벤트가 알려주는 애니메이션 길이(ms).
 *
 * Android는 이 값이 항상 0으로 와서(RN KeyboardEvent 타입에 명시되어 있다)
 * `?? `로는 걸러지지 않는다. 그대로 쓰면 카드가 순간이동한다.
 */
const resolveDuration = (duration: number) => (duration > 0 ? duration : 250);

// 모달의 fade 애니메이션이 끝난 뒤 포커스를 주기 위한 대기 시간(ms).
const FOCUS_DELAY_MS = 200;

/**
 * 이름 수정 모달.
 *
 * 설정 화면의 '이름 수정'과 '강아지 이름 수정'은 문구만 다르고 구조가 같아
 * 하나의 component로 처리한다.
 *
 * 공용 Inputs/TextInput 대신 RN TextInput을 직접 쓴다. 공용 쪽은 값 유무에 따라
 * 배경색이 바뀌는 온보딩용 스타일이라 이 모달의 디자인과 맞지 않는다.
 */
const RenameModal = ({
  visible,
  setVisible,
  title,
  description,
  initialValue = '',
  placeholder = '이름을 입력해주세요.',
  maxLength = 10,
  onSave,
  isPending = false,
}: RenameModalProps) => {
  const [value, setValue] = useState(initialValue);
  const translateY = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  // 모달을 열 때마다 현재 이름으로 되돌린다. 취소로 닫은 뒤 다시 열었을 때
  // 직전에 입력하다 만 값이 남아 있지 않게 하려는 것이다.
  useEffect(() => {
    if (visible) setValue(initialValue);
  }, [visible, initialValue]);

  /**
   * 모달이 열리면 입력창에 포커스를 줘서 키보드를 바로 띄운다.
   *
   * TextInput의 autoFocus를 쓰지 않는 이유: Modal 안에서는 모달 창이 붙기 전에
   * autoFocus가 실행돼 Android에서 자주 먹지 않는다. fade 애니메이션이 끝날 때까지
   * 기다렸다가 직접 focus를 호출한다.
   */
  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => inputRef.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  /**
   * 키보드가 올라오면 카드를 키보드 높이의 절반만큼 끌어올린다.
   *
   * 카드는 화면 정중앙(화면높이/2)에 있고, 키보드를 뺀 영역의 중앙은
   * (화면높이 - 키보드높이)/2 이므로 그 차이가 정확히 키보드높이/2다.
   * 키보드 높이만큼 통째로 밀면 카드가 화면 위쪽에 붙어버린다.
   */
  useEffect(() => {
    if (!visible) return;

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      Animated.timing(translateY, {
        toValue: -e.endCoordinates.height / 2,
        duration: resolveDuration(e.duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(translateY, {
        toValue: 0,
        duration: resolveDuration(e.duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      translateY.setValue(0);
    };
  }, [visible, translateY]);

  const canSave = !!value.trim() && !isPending;

  return (
    <DefaultModal visible={visible} setVisible={setVisible}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <View className='items-center px-[15px] pt-[25px] pb-[15px] w-[336px] bg-white rounded-[10px]'>
          <Text className='font-semibold text-[18px] leading-[22px] tracking-[-0.54px] text-grayscale-700'>
            {title}
          </Text>
          <Text className='mt-[8px] text-center font-normal text-[14px] leading-[22px] text-grayscale-600'>
            {description}
          </Text>

          {/* 입력칸 오른쪽 안에 글자 수(현재/최대)를 겹쳐 보여준다. */}
          <View className='justify-center py-[16px] w-full'>
            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={setValue}
              placeholder={placeholder}
              placeholderTextColor='#BABABA'
              maxLength={maxLength}
              returnKeyType='done'
              onSubmitEditing={() => {
                if (canSave) onSave(value.trim());
              }}
              className='pl-[20px] pr-[64px] min-h-[44px] font-medium text-[13px] text-grayscale-950 bg-green-050 border border-green-500 rounded-[20px]'
            />
            {/* 온보딩 입력칸과 같이, 비어 있으면 회색·값이 있으면 초록 */}
            <Text
              className='absolute right-[20px] font-medium text-[13px]'
              style={{ color: value.trim() ? '#0FD380' : '#BABABA' }}
              pointerEvents='none'
            >
              {value.length}/{maxLength}
            </Text>
          </View>

          {/* 높이는 최소값만 둬서 글자가 커지면 입력칸·버튼이 함께 늘어난다. */}
          <View className='flex-row gap-[10px] min-h-[58px]'>
            <TouchableOpacity
              onPress={() => setVisible(false)}
              className='w-[148px] min-h-[48px] rounded-[5px] bg-grayscale-50 items-center justify-center'
              activeOpacity={0.75}
            >
              <Text className='font-medium text-[12px] text-grayscale-500'>
                취소
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onSave(value.trim())}
              disabled={!canSave}
              className={`w-[148px] min-h-[48px] rounded-[5px] bg-green-500 items-center justify-center ${
                canSave ? '' : 'opacity-40'
              }`}
              activeOpacity={0.75}
            >
              <Text className='font-medium text-[12px] text-green-050'>
                저장
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </DefaultModal>
  );
};

export default RenameModal;
