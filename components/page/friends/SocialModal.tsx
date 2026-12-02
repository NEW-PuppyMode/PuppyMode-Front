import DefaultModal from '@/components/common/DefaultModal';
import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** 키보드가 떠 있는지 */
const useKeyboardShown = () => {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
};

/**
 * 소셜 팝업 공용 틀. 애니메이션 없이 바로 뜨고, 팝업을 다음 영역의 정가운데에 둔다.
 * - 평소: 상태바 아래 ~ 하단바 위
 * - 키보드가 떠 있을 때: 상태바 아래 ~ 키보드 위
 *
 * 모달은 상태바·하단바 뒤까지 화면 전체에 그려져서(statusBarTranslucent, edge-to-edge),
 * 그냥 가운데 정렬하면 두 바까지 포함한 화면의 가운데가 된다. 그래서 두 바 높이만큼 비운다.
 * 키보드가 떠 있으면 KeyboardAvoidingView가 아래를 키보드 높이만큼 비우므로 하단바 여백은 뺀다.
 * 빈 곳 터치는 box-none으로 뒤의 어두운 배경까지 전달돼 팝업이 닫힌다.
 */
export function SocialModal({ visible, onClose, children }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const keyboardShown = useKeyboardShown();

  return (
    <DefaultModal
      animationType='none'
      visible={visible}
      setVisible={(next) => !next && onClose()}
    >
      <KeyboardAvoidingView
        behavior='padding'
        style={styles.fill}
        pointerEvents='box-none'
      >
        <View
          style={[
            styles.center,
            { paddingTop: top, paddingBottom: keyboardShown ? 0 : bottom },
          ]}
          pointerEvents='box-none'
        >
          {children}
        </View>
      </KeyboardAvoidingView>
    </DefaultModal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    width: '100%',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
