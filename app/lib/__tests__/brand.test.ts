import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOGO_SRC, MASCOT_SRC } from "../../components/Brand";

const PUBLIC = join(__dirname, "../../../public");

describe("brand in the admin", () => {
  it("serves the logo and mascot it shows", () => {
    for (const src of [LOGO_SRC, MASCOT_SRC]) expect(existsSync(join(PUBLIC, src)), src).toBe(true);
  });
});
