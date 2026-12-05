import type { CSSProperties } from "react";

/** Brand files served from public/img (copies of the kit in brand/). */
export const MASCOT_SRC = "/img/glintfox-mascot.webp";
export const LOGO_SRC = "/img/glintfox-logo.svg";

const MASCOT_RATIO = 391 / 360;
const LOGO_RATIO = 543.4 / 1702.4; // height / width of the logo's viewBox

/** The fox with its string of lights. Decorative: it never carries meaning of its own. */
export function Mascot({ width = 120, style, className }: { width?: number; style?: CSSProperties; className?: string }) {
  return (
    <img
      src={MASCOT_SRC}
      alt=""
      width={width}
      height={Math.round(width * MASCOT_RATIO)}
      className={className}
      style={{ display: "block", flex: "none", ...style }}
      loading="lazy"
      decoding="async"
    />
  );
}

/** The full-colour logo for light backgrounds. */
export function Logo({ width = 140, style }: { width?: number; style?: CSSProperties }) {
  return <img src={LOGO_SRC} alt="Glintfox" width={width} height={Math.round(width * LOGO_RATIO)} style={{ display: "block", ...style }} />;
}
