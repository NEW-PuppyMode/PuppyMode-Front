import axios from 'axios';

/** 에러 응답 본문의 code 값 (예: 'FRIEND4041'). 서버 응답이 아니면 undefined. */
export const getApiErrorCode = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const code = (error.response?.data as { code?: unknown } | undefined)?.code;
  return typeof code === 'string' ? code : undefined;
};

export const handelError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 500) {
      console.log('500 error');
      console.error(error);
    } else {
      console.log('unknown error');
    }
  }

  console.error(error);
};
