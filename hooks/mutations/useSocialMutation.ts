import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import { SocialAPI } from '@/services/socialData';
import type {
  BlockList,
  ComplaintRequest,
  FriendList,
  ReceivedCheerList,
  ReceivedFriendRequestList,
  SendCheerRequest,
  SocialSummary,
} from '@/types/models/social';
import {
  useMutation,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

// ── 낙관적 업데이트 공통 처리 ─────────────────────────────
// 버튼을 누르면 서버 응답 전에 캐시를 먼저 바꾸고, 실패하면 바꾸기 전 값으로 되돌린다.
// 성공·실패와 상관없이 마지막에 서버 값으로 다시 맞춘다(onSettled → invalidate).

type Snapshot = [QueryKey, unknown][];

/** 진행 중인 조회를 멈추고(응답이 낙관적 값을 덮어쓰지 않게) 현재 캐시를 저장한다. */
const takeSnapshot = async (
  queryClient: QueryClient,
  keys: QueryKey[],
): Promise<Snapshot> => {
  await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
  return keys.map((key) => [key, queryClient.getQueryData(key)]);
};

const restoreSnapshot = (queryClient: QueryClient, snapshot?: Snapshot) => {
  snapshot?.forEach(([key, data]) => queryClient.setQueryData(key, data));
};

const invalidateAll = (queryClient: QueryClient, keys: QueryKey[]) => {
  keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
};

/** summary의 숫자를 바꾸고, 빨간 점(hasBadge)을 서버와 같은 규칙으로 다시 계산한다. */
const updateSummary = (
  queryClient: QueryClient,
  change: (prev: SocialSummary) => Partial<SocialSummary>,
) => {
  queryClient.setQueryData<SocialSummary>(QUERY_KEYS.socialSummary, (prev) => {
    if (!prev) return prev;
    const next = { ...prev, ...change(prev) };
    next.pendingRequestCount = Math.max(0, next.pendingRequestCount);
    next.unreadCheerCount = Math.max(0, next.unreadCheerCount);
    next.hasBadge = next.pendingRequestCount > 0 || next.unreadCheerCount > 0;
    return next;
  });
};

const removeFriendRequest = (queryClient: QueryClient, requestId: number) => {
  queryClient.setQueryData<ReceivedFriendRequestList>(
    QUERY_KEYS.receivedFriendRequests,
    (prev) => {
      if (!prev) return prev;
      const requests = prev.requests.filter((r) => r.requestId !== requestId);
      return { count: requests.length, requests };
    },
  );
  updateSummary(queryClient, (prev) => ({
    pendingRequestCount: prev.pendingRequestCount - 1,
  }));
};

/** 친구 관계가 끊길 때(삭제·차단) 친구 목록과 그 친구가 보낸 응원을 지운다. */
const removeFriendEverywhere = (queryClient: QueryClient, userId: number) => {
  queryClient.setQueryData<FriendList>(QUERY_KEYS.friends, (prev) => {
    if (!prev) return prev;
    const friends = prev.friends.filter((f) => f.userId !== userId);
    return { count: friends.length, friends };
  });

  // 받은 응원은 "현재 친구인 발신자"의 것만 내려오므로 같이 빠진다.
  const cheers = queryClient.getQueryData<ReceivedCheerList>(
    QUERY_KEYS.receivedCheers,
  );
  if (cheers) {
    const removedUnread = cheers.cheers.filter(
      (c) => c.sender.userId === userId && !c.isRead,
    ).length;
    const rest = cheers.cheers.filter((c) => c.sender.userId !== userId);
    queryClient.setQueryData<ReceivedCheerList>(QUERY_KEYS.receivedCheers, {
      count: rest.length,
      cheers: rest,
    });
    updateSummary(queryClient, (prev) => ({
      unreadCheerCount: prev.unreadCheerCount - removedUnread,
    }));
  }
};

// ── 친구 요청 ─────────────────────────────────────────────

/**
 * 요청 보내기는 결과(일반 요청/자동 수락)를 서버만 알아서 낙관적 업데이트를 하지 않는다.
 * 실패 시 화면에서 getApiErrorCode(error)로 코드를 꺼내 FRIEND_REQUEST_MESSAGES 문구를 보여준다.
 */
export const useSendFriendRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (friendCode: string) => SocialAPI.sendFriendRequest(friendCode),
    onSuccess: (result) => {
      // 상대가 먼저 보낸 요청이 자동 수락되면 친구 목록·받은 요청이 바뀐다.
      if (result.autoAccepted) {
        invalidateAll(queryClient, [
          QUERY_KEYS.friends,
          QUERY_KEYS.receivedFriendRequests,
          QUERY_KEYS.socialSummary,
        ]);
      }
    },
  });
};

// 수락: 요청은 바로 목록에서 뺀다. 새 친구의 음주 상태는 서버만 알아서 친구 목록은 다시 받아온다.
export const useAcceptFriendRequestMutation = () => {
  const queryClient = useQueryClient();
  const keys = [QUERY_KEYS.receivedFriendRequests, QUERY_KEYS.socialSummary];
  return useMutation({
    mutationFn: (requestId: number) => SocialAPI.acceptFriendRequest(requestId),
    onMutate: async (requestId) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      removeFriendRequest(queryClient, requestId);
      return { snapshot };
    },
    onError: (_error, _requestId, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, [...keys, QUERY_KEYS.friends]);
    },
  });
};

export const useRejectFriendRequestMutation = () => {
  const queryClient = useQueryClient();
  const keys = [QUERY_KEYS.receivedFriendRequests, QUERY_KEYS.socialSummary];
  return useMutation({
    mutationFn: (requestId: number) => SocialAPI.rejectFriendRequest(requestId),
    onMutate: async (requestId) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      removeFriendRequest(queryClient, requestId);
      return { snapshot };
    },
    onError: (_error, _requestId, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, keys);
    },
  });
};

// ── 친구 ──────────────────────────────────────────────────

// 친구 삭제: 친구 목록·받은 응원에서 그 친구를 바로 뺀다. (실패하면 되돌린다)
export const useDeleteFriendMutation = () => {
  const queryClient = useQueryClient();
  const keys = [
    QUERY_KEYS.friends,
    QUERY_KEYS.receivedCheers,
    QUERY_KEYS.socialSummary,
  ];
  return useMutation({
    mutationFn: (userId: number) => SocialAPI.deleteFriend(userId),
    onMutate: async (userId) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      removeFriendEverywhere(queryClient, userId);
      return { snapshot };
    },
    onError: (_error, _userId, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, keys);
    },
  });
};

// ── 응원 ──────────────────────────────────────────────────

/**
 * 보내자마자 버튼을 '응원 보냄'으로 바꾼다.
 * 이틀 연속 음주한 친구라면 서버 값으로 다시 맞출 때 오늘 날짜로 ACTIVE가 될 수 있다.
 */
export const useSendCheerMutation = () => {
  const queryClient = useQueryClient();
  const keys = [QUERY_KEYS.friends];
  return useMutation({
    mutationFn: ({ userId, ...body }: { userId: number } & SendCheerRequest) =>
      SocialAPI.sendCheer(userId, body),
    onMutate: async ({ userId }) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      queryClient.setQueryData<FriendList>(QUERY_KEYS.friends, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          friends: prev.friends.map((f) =>
            f.userId === userId
              ? { ...f, cheer: { state: 'SENT', targetDate: null } }
              : f,
          ),
        };
      });
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, keys);
    },
  });
};

// 받은 응원 탭 진입 시: 탭 배지·홈 빨간 점을 바로 지운다.
export const useReadReceivedCheersMutation = () => {
  const queryClient = useQueryClient();
  const keys = [QUERY_KEYS.receivedCheers, QUERY_KEYS.socialSummary];
  return useMutation({
    mutationFn: SocialAPI.readReceivedCheers,
    onMutate: async () => {
      const snapshot = await takeSnapshot(queryClient, keys);
      queryClient.setQueryData<ReceivedCheerList>(
        QUERY_KEYS.receivedCheers,
        (prev) =>
          prev && {
            ...prev,
            cheers: prev.cheers.map((c) => ({ ...c, isRead: true })),
          },
      );
      updateSummary(queryClient, () => ({ unreadCheerCount: 0 }));
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, keys);
    },
  });
};

// ── 차단 · 신고 ───────────────────────────────────────────

// 차단하면 친구 관계·둘 사이 응원·대기 중 요청이 모두 삭제된다.
export const useBlockUserMutation = () => {
  const queryClient = useQueryClient();
  const keys = [
    QUERY_KEYS.friends,
    QUERY_KEYS.receivedCheers,
    QUERY_KEYS.receivedFriendRequests,
    QUERY_KEYS.socialSummary,
  ];
  return useMutation({
    mutationFn: (userId: number) => SocialAPI.blockUser(userId),
    onMutate: async (userId) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      removeFriendEverywhere(queryClient, userId);
      return { snapshot };
    },
    onError: (_error, _userId, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      // 차단 목록은 새로 생긴 항목의 정보(blockedAt 등)를 서버만 알아서 다시 받아온다.
      invalidateAll(queryClient, [...keys, QUERY_KEYS.blocks]);
    },
  });
};

export const useUnblockUserMutation = () => {
  const queryClient = useQueryClient();
  const keys = [QUERY_KEYS.blocks];
  return useMutation({
    mutationFn: (userId: number) => SocialAPI.unblockUser(userId),
    onMutate: async (userId) => {
      const snapshot = await takeSnapshot(queryClient, keys);
      queryClient.setQueryData<BlockList>(QUERY_KEYS.blocks, (prev) => {
        if (!prev) return prev;
        const blocks = prev.blocks.filter((b) => b.userId !== userId);
        return { count: blocks.length, blocks };
      });
      return { snapshot };
    },
    onError: (_error, _userId, context) => {
      restoreSnapshot(queryClient, context?.snapshot);
    },
    onSettled: () => {
      invalidateAll(queryClient, keys);
    },
  });
};

// 신고는 화면에 바뀌는 목록이 없어 낙관적 업데이트가 필요 없다.
export const useSendComplaintMutation = () => {
  return useMutation({
    mutationFn: (body: ComplaintRequest) => SocialAPI.sendComplaint(body),
  });
};
