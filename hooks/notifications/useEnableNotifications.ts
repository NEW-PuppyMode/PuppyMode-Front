import { useUpdateNotificationSettingMutation } from '@/hooks/queries/useNotificationSettingQuery';
import { fcmAPI } from '@/services/fcm';
import type { NotificationSettingResult } from '@/services/notification';
import { logNotificationPermissionResponse } from '@/utils/notificationPermission';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import { useCallback } from 'react';
import { Alert, AppState, Linking } from 'react-native';

type NotificationSettingChange = Partial<NotificationSettingResult>;

/** 로그인 직후처럼 따로 정하지 않으면 음주 기록 알림을 켠다. */
const ENABLE_DRINK_NOTIFICATIONS: NotificationSettingChange = {
  receiveNotifications: true,
};

export const useEnableNotifications = () => {
  const { mutateAsync: updateNotificationSetting } =
    useUpdateNotificationSettingMutation();

  /** 토큰을 등록하고 change의 알림을 켠다. (알림 설정 화면에서는 사용자가 켠 스위치만) */
  const registerTokenAndEnable = useCallback(
    async (change: NotificationSettingChange = ENABLE_DRINK_NOTIFICATIONS) => {
      const token = await messaging().getToken();
      await fcmAPI.registerToken(token);
      await updateNotificationSetting(change);
    },
    [updateNotificationSetting],
  );

  /**
   * 기기 알림 권한을 거부했을 때 서버 수신 설정(음주 기록·친구 알림)도 모두 내려준다.
   * 서버 기본값이 ON이라, 이걸 하지 않으면 권한을 거부했는데도 알림 설정 화면
   * 스위치가 켜져 있는 것처럼 보인다.
   */
  const disableOnServer = useCallback(async () => {
    try {
      await updateNotificationSetting({
        receiveNotifications: false,
        receiveFriendNotifications: false,
      });
    } catch (e) {
      console.error('알림 수신 설정 OFF 동기화 실패:', e);
    }
  }, [updateNotificationSetting]);

  /**
   * 기기 알림 권한을 요청하고, 허용하면 change의 알림을 켠다.
   * 거부하면 서버의 두 알림을 모두 끄고 기기 설정으로 안내한다.
   */
  const requestAndEnable = useCallback(
    async (change: NotificationSettingChange = ENABLE_DRINK_NOTIFICATIONS) => {
      try {
        const settings = await notifee.requestPermission();
        const enabled =
          settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
          settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;

        await logNotificationPermissionResponse(enabled);

        if (enabled) {
          await registerTokenAndEnable(change);
          return;
        }

        await disableOnServer();

        Alert.alert(
          '알림 권한 필요',
          '푸시 알림을 받으려면 기기 설정에서 알림을 허용해주세요.',
          [
            { text: '취소', style: 'cancel' },
            {
              text: '설정 열기',
              onPress: () => {
                Linking.openSettings();
                const subscription = AppState.addEventListener(
                  'change',
                  async (nextState) => {
                    if (nextState === 'active') {
                      subscription.remove();
                      const newSettings =
                        await notifee.getNotificationSettings();
                      const nowGranted =
                        newSettings.authorizationStatus ===
                        AuthorizationStatus.AUTHORIZED;
                      if (nowGranted) {
                        await registerTokenAndEnable(change);
                      }
                    }
                  },
                );
              },
            },
          ],
        );
      } catch (e) {
        console.error('FCM 권한 요청 및 토큰 등록 실패:', e);
      }
    },
    [registerTokenAndEnable, disableOnServer],
  );

  return { requestAndEnable, registerTokenAndEnable };
};
