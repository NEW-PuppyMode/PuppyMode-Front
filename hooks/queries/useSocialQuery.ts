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
