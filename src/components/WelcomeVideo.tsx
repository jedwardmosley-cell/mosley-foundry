import { WELCOME_COPY, WELCOME_FILES } from "@/content/welcome";

/** The welcome video, with a link to the complete guide underneath. Used on the first screen and on /welcome. */
export function WelcomeVideo() {
  return (
    <div>
      <video
        controls
        playsInline
        preload="metadata"
        poster={WELCOME_FILES.poster}
        aria-label={WELCOME_COPY.videoLabel}
        className="w-full rounded-2xl bg-navy-deep shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)]"
      >
        <source src={WELCOME_FILES.video} type="video/mp4" />
      </video>
      <p className="mt-3 text-[15px] text-ink-soft">
        {WELCOME_COPY.guideLine}{" "}
        <a href={WELCOME_FILES.guide} target="_blank" rel="noopener" className="btn-link">{WELCOME_COPY.guideButton}</a>
      </p>
    </div>
  );
}
