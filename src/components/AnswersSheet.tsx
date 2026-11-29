import { OctagonAlert } from "lucide-react";
import { CATEGORY_MAP } from "@/game/categories";
import { startsWithLetter } from "@/game/letters";
import { cn } from "@/utils/cn";

/** Hoja rayada de respuestas para el modo en línea. */
export function AnswersSheet({
  categories,
  letter,
  answers,
  onChange,
  disabled,
}: {
  categories: string[];
  letter: string;
  answers: Record<string, string>;
  onChange: (id: string, value: string) => void;
  disabled?: boolean;
}) {
  const cats = categories.map((id) => CATEGORY_MAP[id]).filter(Boolean);
  return (
    <div className="sheet" aria-label={`Respuestas con la letra ${letter}`}>
      <div className="sheet-ruled">
        {cats.map((c) => {
          const v = answers[c.id] ?? "";
          const bad = v.trim().length > 0 && !startsWithLetter(v, letter);
          const Icon = c.icon;
          return (
            <div key={c.id} className="flex h-12 items-center">
              <div className="flex w-[112px] shrink-0 items-center gap-1.5 pl-3 pr-2 text-[12px] font-extrabold leading-tight text-ink-soft">
                <Icon size={15} className="shrink-0 text-muted" />
                <span className="truncate">{c.short}</span>
              </div>
              <div className="relative flex h-full min-w-0 flex-1 items-center">
                <input
                  value={v}
                  onChange={(e) => onChange(c.id, e.target.value)}
                  placeholder={`${c.short} con ${letter}…`}
                  maxLength={32}
                  disabled={disabled}
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  aria-label={`${c.label} con ${letter}`}
                  className={cn(
                    "h-full w-full min-w-0 bg-transparent px-3 font-write text-[22px] leading-none outline-none placeholder:text-muted/50 disabled:opacity-60",
                    bad ? "text-bad" : "text-ink",
                  )}
                />
                {bad && <OctagonAlert size={16} className="absolute right-2 shrink-0 text-bad" aria-label="No empieza con la letra" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
