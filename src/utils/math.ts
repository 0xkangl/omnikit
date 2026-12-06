// 返回 [min, max) 区间的随机整数。
// 使用 CSPRNG（密码生成场景 Math.random 可预测），拒绝采样消除模偏。
export function randomInt(min: number, max: number): number {
  const range = max - min;
  if (range <= 0) return min;
  const UINT32_COUNT = 0x100000000;
  const limit = UINT32_COUNT - (UINT32_COUNT % range);
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return min + (x % range);
}

export function sum(arr: number[]): number {
  let sum = 0;
  arr.forEach((v) => (sum += v));
  return sum;
}
