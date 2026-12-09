import { router } from 'expo-router';
import { Image, Text, TouchableOpacity, View } from 'react-native';

const NavHeader = ({ title }: { title: string }) => {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        width: '100%',
        // 기본 글자 크기에서는 60, 글자가 커지면 그만큼 늘어난다.
        minHeight: 60,
      }}
    >
      <TouchableOpacity onPress={() => router.back()}>
        <Image
          className='w-[8px] h-[16px]'
          source={require('@/assets/images/chevron_left.png')}
          style={{ margin: 10 }}
        />
      </TouchableOpacity>
      {/* 글자가 커져 제목이 길어지면 줄바꿈 대신 '…'로 줄인다. */}
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          fontSize: 20,
          fontWeight: '600',
          lineHeight: 28,
          color: '#282828',
        }}
      >
        {title}
      </Text>
      <View style={{ width: 24 }} />
    </View>
  );
};

export default NavHeader;
