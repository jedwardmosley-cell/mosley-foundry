import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * My statement as a wallpaper: a phone lock screen (1170 x 2532) or a computer screen (2560 x 1440),
 * dark or light, in the app's serif and the colors of the person's book. Only for the person signed in.
 * /statement/wallpaper?size=phone|desktop&theme=dark|light&download=1
 */
const PALETTE = {
  BOTH_HANDS: { dark: { bg: "#0f1726", ink: "#f5f1ea", soft: "#9aa3b2", accent: "#e0922a" }, light: { bg: "#f5f1ea", ink: "#131f35", soft: "#5f6571", accent: "#9b5208" } },
  RENEWAL: { dark: { bg: "#0e282c", ink: "#faf0dc", soft: "#9fb3b2", accent: "#f2b028" }, light: { bg: "#f8f3e8", ink: "#122a2e", soft: "#5c6264", accent: "#965600" } },
} as const;
const RULE_COLORS = ["#1e2f4a", "#5e7a64", "#a8792e", "#6c6b95", "#b05a44"];

const font = (file: string) => readFile(path.join(process.cwd(), "src/app/statement/fonts", file));

export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u) return new Response("Sign in first.", { status: 401 });
  const url = new URL(req.url);
  const desktop = url.searchParams.get("size") === "desktop";
  const theme = url.searchParams.get("theme") === "light" ? "light" : "dark";
  const [profile, identity] = await Promise.all([
    db.profile.findUnique({ where: { userId: u.id }, select: { forgeStatement: true } }),
    db.identityProfile.findUnique({ where: { userId: u.id }, select: { becoming: true } }),
  ]);
  const statement = (profile?.forgeStatement || identity?.becoming || "").trim();
  if (!statement) return new Response("Write My statement first, in the Driver's Seat.", { status: 404 });
  const book = u.edition === "RENEWAL" ? "RENEWAL" : "BOTH_HANDS";
  const c = PALETTE[book][theme];
  const [W, H] = desktop ? [2560, 1440] : [1170, 2532];
  // The text area: below the lock-screen clock on a phone, centered on a computer.
  const boxW = desktop ? 1700 : 960;
  const boxH = desktop ? 820 : 1350;
  // Size the type to the statement: a short one set large, a full paragraph smaller, always inside the box.
  const size = Math.max(desktop ? 40 : 40, Math.min(desktop ? 96 : 88, Math.floor(Math.sqrt((boxW * boxH) / (statement.length * 0.52 * 1.4)))));
  const [regular, italic] = await Promise.all([font("Alegreya-Regular.woff"), font("Alegreya-Italic.woff")]);

  const img = new ImageResponse(
    (
      <div style={{ width: W, height: H, background: c.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: desktop ? "center" : "flex-start", paddingTop: desktop ? 0 : 860 }}>
        <div style={{ width: boxW, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", gap: 14, marginBottom: 34 }}>
            {"FORGE".split("").map((l, i) => (
              <div key={l} style={{ width: 46, height: 46, borderRadius: 23, background: i === 0 && theme === "dark" ? "#3a5a88" : RULE_COLORS[i], color: "#fff", fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Alegreya" }}>{l}</div>
            ))}
          </div>
          <div style={{ fontFamily: "Alegreya", fontStyle: "italic", fontSize: 40, color: c.accent, marginBottom: 26 }}>My statement</div>
          <div style={{ fontFamily: "Alegreya", fontSize: size, lineHeight: 1.36, color: c.ink }}>{statement}</div>
          <div style={{ marginTop: 56, fontFamily: "Alegreya", fontStyle: "italic", fontSize: 32, color: c.soft }}>{book === "RENEWAL" ? "The Road to Renewal" : "Both Hands on the Wheel"}</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: [{ name: "Alegreya", data: regular, style: "normal", weight: 400 }, { name: "Alegreya", data: italic, style: "italic", weight: 400 }] },
  );
  const headers = new Headers(img.headers);
  headers.set("Cache-Control", "private, no-store");
  if (url.searchParams.get("download")) headers.set("Content-Disposition", `attachment; filename="my-statement-${desktop ? "desktop" : "phone"}-${theme}.png"`);
  return new Response(img.body, { status: 200, headers });
}
