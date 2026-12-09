/**
 * 스토어 앱 링크.
 * iOS는 주소의 앱 이름(/멍멍멍멍멍) 부분을 뺐다. 이름 없이도 같은 앱으로 연결되고,
 * 일부 메신저에서 한글 주소가 깨지거나 링크가 중간에 끊기는 것을 막는다.
 */
export const STORE_LINKS = {
  android:
    'https://play.google.com/store/apps/details?id=com.anonymous.puppymode',
  ios: 'https://apps.apple.com/kr/app/id6758366885',
} as const;
