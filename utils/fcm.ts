import { KEYS } from '@/constants/storage';
import { fcmAPI } from '@/services/fcm';
import { handlePushLanding } from '@/utils/pushLanding';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import messaging from '@react-native-firebase/messaging';

export async function deleteFcmToken(): Promise<void> {
  try {
    const token = await messaging().getToken();
    await fcmAPI.deleteToken(token);
  } catch (e) {
    console.error('FCM 토큰 삭제 실패:', e);
  }
}

export const DEFAULT_CHANNEL_ID = 'default';

export async function createDefaultChannel(): Promise<string> {
  return notifee.createChannel({
    id: DEFAULT_CHANNEL_ID,
    name: '기본 알림',
    importance: AndroidImportance.HIGH,
  });
}

export async function displayLocalNotification(
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<void> {
  try {
    const channelId = await createDefaultChannel();
    await notifee.displayNotification({
      title,
      body,
      // 눌렀을 때 landing 값으로 화면을 옮기기 위해 서버 data를 그대로 싣는다.
      data,
      android: { channelId, pressAction: { id: 'default' } },
      ios: {
        sound: 'default',
        // iOS는 기본적으로 포그라운드 알림을 표시하지 않으므로,
        // Android(IMPORTANCE_HIGH 채널)와 동일하게 배너가 뜨도록 명시한다.
        foregroundPresentationOptions: {
          banner: true,
          list: true,
          sound: true,
          badge: true,
        },
      },
    });
  } catch (e) {
    console.error('로컬 알림 표시 실패:', e);
  }
}

export function setupForegroundNotificationHandler(): () => void {
  return messaging().onMessage(async (remoteMessage) => {
    const title = remoteMessage.notification?.title ?? '알림';
    const body = remoteMessage.notification?.body ?? '';
    const data = remoteMessage.data as Record<string, string> | undefined;
    await displayLocalNotification(title, body, data);
  });
}

/**
 * 알림을 눌렀을 때 data.landing으로 화면을 옮긴다. (utils/pushLanding.ts)
 * - 백그라운드에서 받은 FCM 알림: onNotificationOpenedApp
 * - 꺼져 있을 때 받은 FCM 알림: getInitialNotification
 * - 앱을 쓰는 중에 받아 notifee로 띄운 알림: onForegroundEvent / getInitialNotification
 */
export function setupNotificationPressHandler(): () => void {
  messaging()
    .getInitialNotification()
    .then((message) => {
      if (message) handlePushLanding(message.data, message.messageId);
    })
    .catch((e) => console.error('시작 알림 확인 실패:', e));

  notifee
    .getInitialNotification()
    .then((initial) => {
      if (initial)
        handlePushLanding(
          initial.notification.data,
          initial.notification.id,
        );
    })
    .catch((e) => console.error('시작 로컬 알림 확인 실패:', e));

  const unsubscribeOpened = messaging().onNotificationOpenedApp((message) =>
    handlePushLanding(message.data, message.messageId),
  );

  const unsubscribeForeground = notifee.onForegroundEvent(
    ({ type, detail }) => {
      if (type === EventType.PRESS)
        handlePushLanding(detail.notification?.data, detail.notification?.id);
    },
  );

  return () => {
    unsubscribeOpened();
    unsubscribeForeground();
  };
}

// 앱이 백그라운드일 때 notifee로 띄운 알림을 누르면 여기로 온다.
// 등록하지 않으면 notifee가 경고를 남기므로 모듈을 불러올 때 한 번 등록한다.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS)
    handlePushLanding(detail.notification?.data, detail.notification?.id);
});

export function setupTokenRefreshListener(): () => void {
  return messaging().onTokenRefresh(async (token) => {
    try {
      const accessToken = await AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
      if (!accessToken) return;
      await fcmAPI.registerToken(token);
    } catch (e) {
      console.error('FCM 토큰 갱신 등록 실패:', e);
    }
  });
}
