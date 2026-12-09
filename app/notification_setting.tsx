import NavHeader from '@/components/common/NavHeader';
import { Toggle } from '@/components/page/setting/Toggle';
import { useEnableNotifications } from '@/hooks/notifications/useEnableNotifications';
import {
  useNotificationSettingQuery,
  useUpdateNotificationSettingMutation,
} from '@/hooks/queries/useNotificationSettingQuery';
import type { NotificationSettingResult } from '@/services/notification';
import messaging from '@react-native-firebase/messaging';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type SettingKey = keyof NotificationSettingResult;

const ROWS: { key: SettingKey; title: string; description: string }[] = [
  {
    key: 'receiveNotifications',
    title: '음주 기록 알림',
    // '밤 10시'는 서버가 알림을 보내는 시각이다. 서버에서 시각을 바꾸면 이 문구도 고친다.
    description: '매일 밤 10시에 오늘 음주 기록을 잊지 않게 알려드려요',
  },
  {
    key: 'receiveFriendNotifications',
    title: '친구 알림',
    description: '친구 요청·수락, 받은 응원을 알려드려요',
  },
];

/** 설정 > 알림 설정. 음주 기록 알림과 친구 알림(친구 요청·수락·응원)을 따로 켜고 끈다. */
export default function NotificationSettingScreen() {
  const { data: setting } = useNotificationSettingQuery();
  const { mutate: updateSetting } = useUpdateNotificationSettingMutation();
  const { requestAndEnable } = useEnableNotifications();

  // 기기 알림 권한. 확인하기 전(null)에는 안내 줄을 띄우지 않는다.
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const checkPermission = useCallback(async () => {
    const status = await messaging().hasPermission();
    setHasPermission(
      status === messaging.AuthorizationStatus.AUTHORIZED ||
        status === messaging.AuthorizationStatus.PROVISIONAL,
    );
  }, []);

  // 화면 진입 시, 그리고 기기 설정에서 권한을 바꾸고 앱으로 돌아왔을 때
  // 권한을 다시 읽어 안내 줄을 최신으로 유지한다.
  useFocusEffect(
    useCallback(() => {
      checkPermission();
      const subscription = AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') checkPermission();
      });
      return () => subscription.remove();
    }, [checkPermission]),
  );

  // 기기 권한은 꺼져 있는데 서버 설정은 켜져 있어, 스위치는 ON인데 알림이 오지 않는 상태
  const showPermissionNotice =
    hasPermission === false &&
    (!!setting?.receiveNotifications || !!setting?.receiveFriendNotifications);

  const handleToggle = (key: SettingKey, value: boolean) => {
    // 권한 없이 켜면 권한부터 요청한다. 허용하면 누른 스위치만 켜지고,
    // 거부하면 두 알림이 모두 꺼진다. (useEnableNotifications 참고)
    if (value && !hasPermission) {
      requestAndEnable({ [key]: true });
      return;
    }
    updateSetting({ [key]: value });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <NavHeader title='알림 설정' />

      {showPermissionNotice && (
        <TouchableOpacity
          style={styles.permissionNotice}
          activeOpacity={0.7}
          onPress={() => Linking.openSettings()}
        >
          <Text style={styles.permissionNoticeText}>
            기기 알림이 꺼져 있어 알림을 받을 수 없어요.
          </Text>
          <Text style={styles.permissionNoticeAction}>설정 열기</Text>
        </TouchableOpacity>
      )}

      {/* 토글만이 아니라 줄 전체를 누르면 켜고 끈다. 토글은 모양만 그린다. */}
      {ROWS.map(({ key, title, description }) => {
        const value = setting?.[key] ?? false;
        // 서버 값을 받기 전에는 무엇을 바꾸는지 몰라 누를 수 없게 한다.
        const disabled = !setting;
        return (
          <Pressable
            key={key}
            onPress={() => handleToggle(key, !value)}
            disabled={disabled}
            // 흐리게 하면 토글 색까지 흐려지므로, 누르는 동안 배경색만 바꾼다.
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole='switch'
            accessibilityLabel={title}
            accessibilityHint={description}
            accessibilityState={{ checked: value, disabled }}
          >
            <View style={styles.texts}>
              <Text style={styles.text}>{title}</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
            <Toggle value={value} disabled={disabled} />
          </Pressable>
        );
      })}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // 설정 화면의 줄과 같은 모양. 설명 줄이 들어가 높이를 고정하지 않고 위아래 여백을 둔다.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F8F8',
  },
  rowPressed: {
    backgroundColor: '#F8F8F8',
  },
  // 설명이 길어 줄바꿈돼도 토글을 밀어내지 않게 남는 폭만 쓴다.
  texts: {
    flex: 1,
    rowGap: 2,
  },
  text: {
    color: '#282828',
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 22,
  },
  // 친구 목록의 '강아지 · LV' 글씨와 같은 모양
  description: {
    color: '#868686',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  permissionNotice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFF4F4',
  },
  permissionNoticeText: {
    flex: 1,
    color: '#D14343',
    fontSize: 13,
    lineHeight: 18,
  },
  permissionNoticeAction: {
    marginLeft: 12,
    color: '#D14343',
    fontSize: 13,
    fontWeight: '600',
  },
});
