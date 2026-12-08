/** Ways to keep My statement in front of you: a phone or computer wallpaper, dark or light, and a page to print. */
export function KeepStatement() {
  const wall = (size: string, theme: string) => `/statement/wallpaper?size=${size}&theme=${theme}&download=1`;
  return (
    <div className="mt-4 rounded-2xl border border-line/70 px-4 py-3.5">
      <p className="text-[15px] font-medium text-heading">Keep it close</p>
      <p className="mt-0.5 text-sm text-ink-soft">Put My statement where you&apos;ll see it every day.</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <span>Phone wallpaper: <a href={wall("phone", "dark")} className="btn-link">dark</a> · <a href={wall("phone", "light")} className="btn-link">light</a></span>
        <span>Computer: <a href={wall("desktop", "dark")} className="btn-link">dark</a> · <a href={wall("desktop", "light")} className="btn-link">light</a></span>
        <a href="/statement/print" className="btn-link">Print it</a>
      </div>
    </div>
  );
}
