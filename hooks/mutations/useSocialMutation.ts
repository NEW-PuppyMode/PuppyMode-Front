import { QUERY_KEYS } from '@/hooks/queries/queryKeys';
import { SocialAPI } from '@/services/socialData';
import { useMutation, useQueryClient } from '@tanstack/react-query';

// 수락하면 요청 목록에서 빠지고 친구 목록에 추가되며, 받은 요청 수(빨간 점)도 바뀐다.
export const useAcceptFriendRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: number) => SocialAPI.acceptFriendRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.receivedFriendRequests,
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.friends });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.socialSummary });
    },
  });
};

export const useRejectFriendRequestMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: number) => SocialAPI.rejectFriendRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.receivedFriendRequests,
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.socialSummary });
    },
  });
};

// 읽음 처리 후 안 읽은 응원 수(탭 배지·홈 빨간 점)를 다시 받아온다.
export const useReadReceivedCheersMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: SocialAPI.readReceivedCheers,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.socialSummary });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.receivedCheers });
    },
  });
};
