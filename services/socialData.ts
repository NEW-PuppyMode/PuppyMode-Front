import type {
  AcceptFriendRequestResult,
  BlockList,
  CheerTemplateList,
  ComplaintRequest,
  FriendCode,
  FriendList,
  FriendProfile,
  ReceivedCheerList,
  ReceivedFriendRequestList,
  SendCheerRequest,
  SendFriendRequestResult,
  SocialSummary,
} from '@/types/models/social';
import { axiosInstance } from '.';

export const SocialAPI = {
  /** 홈 친구 아이콘의 빨간 점 여부와 받은 요청·안 읽은 응원 수 */
  getSummary: async (): Promise<SocialSummary> => {
    const response = await axiosInstance.get('/social/summary');
    return response.data.result;
  },

  // ── 친구 ──────────────────────────────────────────────

  /** 내 친구 목록 (username 가나다순) */
  getFriends: async (): Promise<FriendList> => {
    const response = await axiosInstance.get('/friends');
    return response.data.result;
  },

  /** 친구 프로필 팝업. 친구만 조회할 수 있다. */
  getFriendProfile: async (userId: number): Promise<FriendProfile> => {
    const response = await axiosInstance.get(`/friends/${userId}/profile`);
    return response.data.result;
  },

  /** 내 친구 코드. 없으면 이 시점에 발급되고 이후에는 같은 코드가 온다. */
  getMyFriendCode: async (): Promise<FriendCode> => {
    const response = await axiosInstance.get('/friends/code');
    return response.data.result;
  },

  /** 친구 삭제. 차단이 아니라서 이후 다시 친구 요청을 보낼 수 있다. */
  deleteFriend: async (userId: number): Promise<void> => {
    await axiosInstance.delete(`/friends/${userId}`);
  },

  // ── 친구 요청 ─────────────────────────────────────────

  /**
   * 친구 코드로 요청을 보낸다. friendCode는 앞자리 0을 지키기 위해 문자열로 보낸다.
   * 실패 시 에러 응답의 code는 FriendRequestErrorCode 중 하나다. (getApiErrorCode로 꺼낸다)
   */
  sendFriendRequest: async (
    friendCode: string,
  ): Promise<SendFriendRequestResult> => {
    const response = await axiosInstance.post('/friend-requests', {
      friendCode,
    });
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

  // ── 응원 ──────────────────────────────────────────────

  /** 분류(장난/위로/응원)별 응원 문구 */
  getCheerTemplates: async (): Promise<CheerTemplateList> => {
    const response = await axiosInstance.get('/cheer-templates');
    return response.data.result;
  },

  sendCheer: async (userId: number, body: SendCheerRequest): Promise<void> => {
    await axiosInstance.post(`/friends/${userId}/cheers`, body);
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

  // ── 차단 · 신고 ───────────────────────────────────────

  /** 내가 차단한 사용자 (최근 차단순) */
  getBlocks: async (): Promise<BlockList> => {
    const response = await axiosInstance.get('/blocks');
    return response.data.result;
  },

  /** 친구를 차단한다. 친구 관계·둘 사이 응원·대기 중 요청이 모두 삭제된다. */
  blockUser: async (userId: number): Promise<void> => {
    await axiosInstance.post('/blocks', { userId });
  },

  /** 차단 해제. 친구 관계는 복구되지 않는다. */
  unblockUser: async (userId: number): Promise<void> => {
    await axiosInstance.delete(`/blocks/${userId}`);
  },

  /** 신고. 자동으로 차단되지 않는다. */
  sendComplaint: async (body: ComplaintRequest): Promise<void> => {
    await axiosInstance.post('/complaints', body);
  },
};
