import {
  notificationAPI,
  type NotificationSettingResult,
} from '@/services/notification';
import { logEvent } from '@/utils/analytics';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from './queryKeys';

// enabled는 로그인 전에 호출되지 않도록 막는 용도다. 기본값이 true라 기존 호출부는
// 그대로 동작한다.
export const useNotificationSettingQuery = (enabled = true) => {
  return useQuery({
    queryKey: QUERY_KEYS.notificationSetting,
    queryFn: notificationAPI.getSettings,
    enabled,
  });
};

/**
 * 바꿀 값만 넘기면 된다. 예: mutate({ receiveFriendNotifications: false })
 * 서버에는 넘기지 않은 값을 현재 값으로 채워 두 값을 모두 보낸다.
 * 로그인 직후처럼 캐시가 비어 있으면 서버에서 현재 값을 먼저 받아온다.
 * (기본값으로 채우면 사용자가 꺼 둔 다른 알림이 다시 켜질 수 있다)
 */
export const useUpdateNotificationSettingMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: Partial<NotificationSettingResult>) => {
      // onMutate가 먼저 실행되므로, 캐시가 있었다면 여기엔 이미 change가 반영돼 있다.
      const current =
        queryClient.getQueryData<NotificationSettingResult>(
          QUERY_KEYS.notificationSetting,
        ) ?? (await notificationAPI.getSettings());
      return notificationAPI.updateSettings({ ...current, ...change });
    },
    onMutate: async (change) => {
      await queryClient.cancelQueries({
        queryKey: QUERY_KEYS.notificationSetting,
      });
      const previous = queryClient.getQueryData<NotificationSettingResult>(
        QUERY_KEYS.notificationSetting,
      );
      // 캐시가 없으면 화면에 보여줄 값도 없으니 낙관적 값을 넣지 않는다.
      if (previous) {
        queryClient.setQueryData<NotificationSettingResult>(
          QUERY_KEYS.notificationSetting,
          { ...previous, ...change },
        );
      }
      return { previous };
    },
    onError: (_err, _change, context) => {
      queryClient.setQueryData(
        QUERY_KEYS.notificationSetting,
        context?.previous,
      );
    },
    onSuccess: (data, _change, context) => {
      queryClient.setQueryData(QUERY_KEYS.notificationSetting, data);

      // 로그인할 때마다 registerTokenAndEnable이 true로 다시 저장하므로, 값이
      // 실제로 바뀐 경우에만 남긴다. 이전 값을 모르면 "변경"이라 할 수 없어 건너뛴다.
      // 음주 기록 알림은 기존 통계와 이어지도록 이벤트 이름을 그대로 두고,
      // 친구 알림은 별도 이벤트로 남긴다.
      const previous = context?.previous;
      if (
        previous &&
        previous.receiveNotifications !== data.receiveNotifications
      ) {
        logEvent('notification_setting_changed', {
          enabled: data.receiveNotifications,
        });
      }
      if (
        previous &&
        previous.receiveFriendNotifications !== data.receiveFriendNotifications
      ) {
        logEvent('friend_notification_setting_changed', {
          enabled: data.receiveFriendNotifications,
        });
      }
    },
  });
};
