import { afterPrefix } from "@/content/forgeLines";

/**
 * A text box that starts with fixed words ("I am", "I notice"). The client finishes the sentence.
 * An older answer that does not start with those words is shown whole, without the fixed start, so nothing is lost.
 */
export function PrefixedBox({ name, prefix, saved, placeholder, maxLength = 1500, id, minRows = 2 }: {
  name: string; prefix: string; saved: string; placeholder?: string; maxLength?: number; id?: string; minRows?: number;
}) {
  const rest = afterPrefix(prefix, saved);
  const fixed = !!prefix && rest !== null;
  const shown = fixed ? rest : saved;
  const rows = Math.min(8, Math.max(minRows, Math.ceil((shown?.length ?? 0) / 34)));
  // A short starter ("I am") sits beside the box. A longer one sits on its own statement above it, so the box keeps its width on a phone.
  const long = prefix.length > 8;
  return (
    <div className={`inputbox ${long ? "!flex-col" : "items-start"}`}>
      {fixed && <span className={`block font-serif text-[17px] leading-6 text-heading select-none ${long ? "px-4 pt-3" : "pl-4 pr-1.5 py-3 whitespace-nowrap"}`}>{prefix}</span>}
      {fixed && <input type="hidden" name={`${name}__p`} value="1" />}
      <textarea id={id ?? name} name={name} rows={rows} maxLength={maxLength} defaultValue={shown} placeholder={placeholder}
        className={`resize-none bg-transparent pr-4 text-[15px] leading-6 focus:outline-none ${long && fixed ? "block w-full pl-4 pt-1 pb-3" : `flex-1 min-w-0 py-3 ${fixed ? "" : "pl-3.5"}`}`} />
    </div>
  );
}
