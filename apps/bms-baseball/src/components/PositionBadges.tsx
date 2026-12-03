import { positionLabel, positionShort } from "@/lib/signup";

/** Small position chips: solid for "can play", outlined for "willing to try". */
export function PositionBadges({ ids, outline }: { ids: string[]; outline?: boolean }) {
  if (ids.length === 0) return <span className="text-muted">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {ids.map((id) => (
        <abbr
          key={id}
          title={positionLabel(id)}
          className={`rounded-md px-1.5 py-0.5 text-xs font-bold no-underline ${
            outline ? "border border-bms/40 text-bms" : "bg-bms text-white"
          }`}
        >
          {positionShort(id)}
        </abbr>
      ))}
    </span>
  );
}
