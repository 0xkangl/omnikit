export type BrandMarkProps = {
  size?: number;
  className?: string;
};

/**
 * OmniKit 精密基准环徽标（Datum Dial）：
 * 290° 切口机械 O 环 + 右上 45° 游标校准刻度 + 中央朱红基准定位芯。
 */
export function BrandMark({ size = 18, className }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M 26.83 14.09 A 11 11 0 1 1 17.91 5.17"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="butt"
      />
      <line
        x1="21.8"
        y1="10.2"
        x2="25.62"
        y2="6.38"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="butt"
      />
      <circle cx="16" cy="16" r="4.4" fill="var(--signal-accent)" />
    </svg>
  );
}

export default BrandMark;
