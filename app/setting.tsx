import ChevronLeftImage from '@/assets/images/chevron_left.png';
import DefaultModal from '@/components/common/DefaultModal';
import PolicyModal from '@/components/page/setting/PolicyModal';
import RenameModal from '@/components/page/setting/RenameModal';
import SettingBtn from '@/components/page/setting/SettingBtn';
import {
  SettingDivider,
  SettingSectionHeader,
} from '@/components/page/setting/SettingSection';
import { APP_VERSION } from '@/constants/appVersion';
import { POLICY_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/AuthContext';
import { useRenamePuppyMutation } from '@/hooks/mutations/useRenamePuppyMutation';
import { useRenameUserMutation } from '@/hooks/mutations/useRenameUserMutation';
import { useEnableNotifications } from '@/hooks/notifications/useEnableNotifications';
import {
  useNotificationSettingQuery,
  useUpdateNotificationSettingMutation,
} from '@/hooks/queries/useNotificationSettingQuery';
import {
  PUPPY_QUERY_KEYS,
  usePuppyInfoQuery,
} from '@/hooks/queries/usePuppyInfoQuery';
import { logEvent } from '@/utils/analytics';
import messaging from '@react-native-firebase/messaging';
import { useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  AppState,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Setting = () => {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [policyModalVisible, setPolicyModalVisible] = useState(false);
  const [policyModalType, setPolicyModalType] = useState<
    'terms_of_uses' | 'privacy_policies'
  >('terms_of_uses');

  const [signOutModalVisible, setSignOutModalVisible] = useState(false);
  const [puppyNameModalVisible, setPuppyNameModalVisible] = useState(false);
  const [userNameModalVisible, setUserNameModalVisible] = useState(false);

  const { logout } = useAuth();
  const { data: puppyInfo } = usePuppyInfoQuery();
  const { mutate: renamePuppy, isPending: isRenamingPuppy } =
    useRenamePuppyMutation();
  const { mutate: renameUser, isPending: isRenamingUser } =
    useRenameUserMutation();
  const { data: notificationSetting } = useNotificationSettingQuery();
  const { mutate: updateNotificationSetting } =
    useUpdateNotificationSettingMutation();
  const { requestAndEnable } = useEnableNotifications();

  const [hasNotifPermission, setHasNotifPermission] = useState(false);

  const checkPermission = useCallback(async () => {
    const status = await messaging().hasPermission();
    setHasNotifPermission(
      status === messaging.AuthorizationStatus.AUTHORIZED ||
        status === messaging.AuthorizationStatus.PROVISIONAL,
    );
  }, []);

  // 화면 진입 시, 그리고 OS 설정에서 권한을 바꾸고 앱으로 복귀했을 때
  // OS 권한 상태를 다시 읽어 안내 배너를 최신으로 유지한다.
  useFocusEffect(
    useCallback(() => {
      checkPermission();
      const subscription = AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') {
          checkPermission();
        }
      });
      return () => subscription.remove();
    }, [checkPermission]),
  );

  // OS 권한은 거부됐는데 서버 설정은 켜져 있는 상태(조용한 실패, 토글은 ON).
  const showPermissionNotice =
    !hasNotifPermission && !!notificationSetting?.receiveNotifications;

  const notifyRenameFailed = () => {
    Alert.alert('이름을 바꾸지 못했어요', '잠시 후 다시 시도해 주세요.', [
      { text: '확인' },
    ]);
  };

  const handleRenamePuppy = (puppyName: string) => {
    renamePuppy(puppyName, {
      onSuccess: () => setPuppyNameModalVisible(false),
      onError: notifyRenameFailed,
    });
  };

  const handleRenameUser = (userName: string) => {
    renameUser(userName, {
      onSuccess: () => setUserNameModalVisible(false),
      onError: notifyRenameFailed,
    });
  };

  const handleNotificationToggle = (value: boolean) => {
    if (value && !hasNotifPermission) {
      requestAndEnable();
      return;
    }
    updateNotificationSetting({ receiveNotifications: value });
  };

  // useEffect(() => {
  //   crashlytics().log('screen: /setting mounted');
  // }, []);

  return (
    <View style={styles.container}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: 48,
          paddingHorizontal: 8,
          paddingVertical: 16,
          width: '100%',
          height: 60,
        }}
      >
        <TouchableOpacity onPress={() => router.back()} className='px-[8px]'>
          <Image
            className='w-[8px] h-[16px]'
            source={ChevronLeftImage}
            style={{ margin: 10 }}
          />
        </TouchableOpacity>
        <Text
          style={{
            fontSize: 20,
            fontWeight: '600',
            lineHeight: 28,
            color: '#282828',
          }}
        >
          설정
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* edge-to-edge에서 마지막 항목이 하단 내비게이션 바에 가려지지 않도록 기기별 inset만큼 띄운다. */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        <SettingSectionHeader title='내 프로필' />
        <SettingBtn
          title='내 이름'
          value={puppyInfo?.currentMyName}
          onPress={() => setUserNameModalVisible(true)}
        />
        <SettingBtn
          title='강아지 이름'
          value={puppyInfo?.currentPuppyName}
          onPress={() => setPuppyNameModalVisible(true)}
          hideBorder
        />

        <SettingDivider />

        <SettingSectionHeader title='일반' />
        <View style={styles.view}>
          <Text style={styles.text}>알림 수신</Text>
          <Switch
            value={notificationSetting?.receiveNotifications ?? false}
            onValueChange={handleNotificationToggle}
            trackColor={{ false: '#E0E0E0', true: '#00A775' }}
            thumbColor='#ffffff'
          />
        </View>

        {showPermissionNotice && (
          <TouchableOpacity
            style={styles.permissionNotice}
            activeOpacity={0.7}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.permissionNoticeText}>
              기기 알림이 꺼져 있어 알림을 받을 수 없어요.
            </Text>
            <Text style={styles.permissionNoticeAction}>설정 열기</Text>
          </TouchableOpacity>
        )}

        <SettingBtn
          title='이용약관'
          onPress={() => {
            setPolicyModalVisible(true);
            setPolicyModalType('terms_of_uses');
          }}
        />
        <SettingBtn
          title='개인정보 처리방침'
          onPress={() => {
            setPolicyModalVisible(true);
            setPolicyModalType('privacy_policies');
          }}
        />

        <SettingDivider />

        <SettingBtn
          title='탈퇴하기'
          onPress={() => {
            router.push('/delete_account');
          }}
        />
        <SettingBtn
          title='로그아웃'
          onPress={() => {
            setSignOutModalVisible(true);
          }}
        />
        <View style={[styles.view, styles.noBorder]}>
          <Text style={styles.text}>앱 버전</Text>
          <Text style={styles.text}>{APP_VERSION}</Text>
        </View>
      </ScrollView>

      <RenameModal
        visible={userNameModalVisible}
        setVisible={setUserNameModalVisible}
        title='이름 수정'
        description='친구들에게 보여질 이름이에요'
        initialValue={puppyInfo?.currentMyName ?? ''}
        onSave={handleRenameUser}
        isPending={isRenamingUser}
      />

      <RenameModal
        visible={puppyNameModalVisible}
        setVisible={setPuppyNameModalVisible}
        title='강아지 이름 수정'
        description='내 강아지의 새 이름을 지어주세요'
        initialValue={puppyInfo?.currentPuppyName ?? ''}
        onSave={handleRenamePuppy}
        isPending={isRenamingPuppy}
      />

      <PolicyModal
        title={
          policyModalType === 'terms_of_uses' ? '이용약관' : '개인정보 처리방침'
        }
        content={POLICY_MESSAGES[policyModalType]}
        visible={policyModalVisible}
        setPolicyModalVisible={setPolicyModalVisible}
      />
      <DefaultModal
        visible={signOutModalVisible}
        setVisible={setSignOutModalVisible}
      >
        <View className='justify-between p-[15px] pt-[35px] w-[336px] h-[154px] bg-white rounded-[10px]'>
          <Text className='text-center font-semibold text-[18px] text-grayscale-700'>
            정말 로그아웃을 하시겠습니까?
          </Text>

          <View className='flex-row justify-between'>
            <TouchableOpacity
              className='w-[148px] h-[48px] rounded-[5px] border border-green-500 items-center justify-center'
              onPress={() => setSignOutModalVisible(false)}
              activeOpacity={0.75}
            >
              <Text className='font-medium text-[12px] text-green-500'>
                취소
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                setSignOutModalVisible(false);
                // AuthContext.logout은 탈퇴에서도 쓰이므로, 사용자가 직접 로그아웃한
                // 이 지점에서만 이벤트를 남긴다.
                logEvent('logout');
                await logout();
                router.replace('/signin');

                queryClient.removeQueries({
                  queryKey: PUPPY_QUERY_KEYS.puppyInfo,
                });
              }}
              className='w-[148px] h-[48px] rounded-[5px] bg-green-500 items-center justify-center'
              activeOpacity={0.75}
            >
              <Text className='font-medium text-[12px] text-green-050'>
                확인
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </DefaultModal>
    </View>
  );
};

export default Setting;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  view: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F8F8',
  },
  noBorder: {
    borderBottomWidth: 0,
  },
  text: {
    color: '#282828',
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 22,
  },
  permissionNotice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFF4F4',
  },
  permissionNoticeText: {
    flex: 1,
    color: '#D14343',
    fontSize: 13,
    lineHeight: 18,
  },
  permissionNoticeAction: {
    marginLeft: 12,
    color: '#D14343',
    fontSize: 13,
    fontWeight: '600',
  },
});
