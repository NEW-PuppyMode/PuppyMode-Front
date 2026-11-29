const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

/** 마지막 글자가 받침 있는 한글인지 */
const hasBatchim = (word: string): boolean => {
  const code = word.charCodeAt(word.length - 1);
  if (Number.isNaN(code) || code < HANGUL_START || code > HANGUL_END) {
    return false;
  }
  return (code - HANGUL_START) % 28 !== 0;
};

/**
 * 이름 뒤에 주격 조사를 붙인다. 디자인 문구 기준으로 받침이 있으면 '이가', 없으면 '가'.
 * 예) 박쫑쫑 → 박쫑쫑이가, 김뭉뭉입니다 → 김뭉뭉입니다가
 * 한글이 아닌 글자(영문·숫자)로 끝나면 받침을 알 수 없어 '가'를 붙인다.
 */
export const withSubjectParticle = (name: string): string =>
  `${name}${hasBatchim(name) ? '이가' : '가'}`;
