import type {
  AcceptFriendRequestResult,
  FriendList,
  ReceivedCheerList,
  ReceivedFriendRequestList,
  SocialSummary,
} from '@/types/models/social';
import { axiosInstance } from '.';

export const SocialAPI = {
  /** 홈 친구 아이콘의 빨간 점 여부와 받은 요청·안 읽은 응원 수 */
  getSummary: async (): Promise<SocialSummary> => {
    const response = await axiosInstance.get('/social/summary');
    return response.data.result;
  },

  /** 내 친구 목록 (username 가나다순) */
  getFriends: async (): Promise<FriendList> => {
    const response = await axiosInstance.get('/friends');
    return response.data.result;
  },

  /** 내가 받은 PENDING 친구 요청 (최신순) */
  getReceivedFriendRequests: async (): Promise<ReceivedFriendRequestList> => {
    const response = await axiosInstance.get('/friend-requests/received');
    return response.data.result;
  },

  acceptFriendRequest: async (
    requestId: number,
  ): Promise<AcceptFriendRequestResult> => {
    const response = await axiosInstance.post(
      `/friend-requests/${requestId}/accept`,
    );
    return response.data.result;
  },

  rejectFriendRequest: async (requestId: number): Promise<void> => {
    await axiosInstance.post(`/friend-requests/${requestId}/reject`);
  },

  /** 만료 전 받은 응원 (최신순) */
  getReceivedCheers: async (): Promise<ReceivedCheerList> => {
    const response = await axiosInstance.get('/cheers/received');
    return response.data.result;
  },

  /** 안 읽은 받은 응원을 모두 읽음 처리. 「받은 응원」 탭 진입 시 호출한다. */
  readReceivedCheers: async (): Promise<void> => {
    await axiosInstance.post('/cheers/received/read');
  },
};
