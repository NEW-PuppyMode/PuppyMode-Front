import { SocialAPI } from '@/services/socialData';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from './queryKeys';

export const useSocialSummaryQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.socialSummary,
    queryFn: SocialAPI.getSummary,
  });
};

export const useFriendsQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.friends,
    queryFn: SocialAPI.getFriends,
  });
};

export const useReceivedFriendRequestsQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.receivedFriendRequests,
    queryFn: SocialAPI.getReceivedFriendRequests,
  });
};

export const useReceivedCheersQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.receivedCheers,
    queryFn: SocialAPI.getReceivedCheers,
  });
};

/** userId가 없으면(팝업이 닫혀 있으면) 호출하지 않는다. */
export const useFriendProfileQuery = (userId: number | null) => {
  return useQuery({
    queryKey: QUERY_KEYS.friendProfile(userId ?? -1),
    queryFn: () => SocialAPI.getFriendProfile(userId as number),
    enabled: userId !== null,
  });
};

// 한 번 발급되면 바뀌지 않는 값이라 다시 받아오지 않는다.
export const useMyFriendCodeQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.friendCode,
    queryFn: SocialAPI.getMyFriendCode,
    staleTime: Infinity,
  });
};

// 응원 문구는 자주 바뀌지 않아 1시간 동안 캐시를 그대로 쓴다.
export const useCheerTemplatesQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.cheerTemplates,
    queryFn: SocialAPI.getCheerTemplates,
    staleTime: 60 * 60 * 1000,
  });
};

export const useBlocksQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.blocks,
    queryFn: SocialAPI.getBlocks,
  });
};
