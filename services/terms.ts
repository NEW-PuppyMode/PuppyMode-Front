import { axiosInstance } from '.';

export interface TermsAgreementResponse {
  isSuccess: boolean;
  code: string;
  message: string;
}

export const termsAPI = {
  /**
   * 현재 버전 약관(만 14세 이상, 서비스 이용약관)에 동의한다.
   *
   * 두 값이 모두 true여야 하고 하나라도 false면 400(TERMS4001)이다.
   * 이미 동의한 상태에서 다시 불러도 200이라 중복 호출은 괜찮다.
   * 동의하면 /auth/me의 termsAgreed가 true가 된다.
   */
  agree: async (): Promise<TermsAgreementResponse> => {
    const response = await axiosInstance.post<TermsAgreementResponse>(
      '/terms/agreement',
      { ageOver14: true, serviceTerms: true },
    );

    if (!response.data.isSuccess) {
      throw new Error(response.data.message);
    }

    return response.data;
  },
};
