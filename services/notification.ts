import { axiosInstance } from '.';

export interface NotificationSettingResult {
  /** 음주 기록 알림 */
  receiveNotifications: boolean;
  /** 친구 알림 (친구 요청·응원) */
  receiveFriendNotifications: boolean;
}

export const notificationAPI = {
  getSettings: async (): Promise<NotificationSettingResult> => {
    const response = await axiosInstance.get('/notification-settings');
    return response.data.result;
  },

  // 문서 예시가 두 값을 함께 보내므로, 호출부는 항상 두 값을 모두 채워서 넘긴다.
  updateSettings: async (
    settings: NotificationSettingResult,
  ): Promise<NotificationSettingResult> => {
    const response = await axiosInstance.patch(
      '/notification-settings',
      settings,
    );
    return response.data.result;
  },
};
