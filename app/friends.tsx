import NavHeader from '@/components/common/NavHeader';
import { SafeAreaView } from 'react-native-safe-area-context';

// 친구 화면. 헤더·탭·목록은 다음 단계에서 채운다.
export default function FriendsScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FBFBFB' }}>
      <NavHeader title='친구' />
    </SafeAreaView>
  );
}
