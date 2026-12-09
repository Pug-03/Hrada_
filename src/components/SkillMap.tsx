import { ChevronDown } from "lucide-react";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";

import { SKILLS, skillName } from "@/data/skills";
import type { Employee, SkillId } from "@/data/types";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { cn } from "@/lib/cn";
import { useName, useT } from "@/lib/i18n";
import {
  calcWorkforceHealth,
  isOverloaded,
  OWNERSHIP_BAR,
  personToGrow,
  sharedSkillEdges,
  skillLevelOf,
} from "@/lib/scoring";
import { byDepartment, byLevel, levelX } from "@/lib/skillMap";

import { photoOf } from "@/data/avatars";

import { carryAvatar, initialOf, Portrait } from "./ui/Avatar";
import { NumericText } from "./ui/NumericText";

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Everyone in the company, one dot each. With no skill chosen they stand with
 * their department; choose one and each person walks to their own level, so
 * who is past the line the work needs can be seen rather than read.
 */
export function SkillMap({
  employees,
  skill,
  onSkill,
  spotlight,
}: {
  employees: Employee[];
  skill: SkillId | null;
  onSkill: (skill: SkillId | null) => void;
  /** Someone the page is talking about, ringed on the map while that is pointed at. */
  spotlight?: string | null;
}) {
  const t = useT();
  const name = useName();
  const navigate = useNavigate();
  const coarse = useCoarsePointer();
  const field = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);

  useLayoutEffect(() => {
    const node = field.current;
    if (!node) return;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const shown = skill;
  const space = width || 880;
  const health = useMemo(() => calcWorkforceHealth(employees), [employees]);
  const edges = useMemo(() => sharedSkillEdges(employees), [employees]);
  const grouped = useMemo(
    () => byDepartment(employees, space),
    [employees, space],
  );
  const levelled = useMemo(
    () => (skill ? byLevel(employees, skill, space) : null),
    [employees, skill, space],
  );
  const layout = shown && levelled ? levelled : grouped;

  // A skill no job or project asks for is drawn against the level at which a
  // person can lead it, and the words must not claim that work needs it.
  const wanted = health.demand.find((d) => d.skillId === shown)?.requiredLevel;
  const needed = wanted ?? OWNERSHIP_BAR;
  const ranked = useMemo(
    () =>
      shown
        ? employees
            .filter((e) => skillLevelOf(e, shown) > 0)
            .sort((a, b) => skillLevelOf(b, shown) - skillLevelOf(a, shown))
        : [],
    [employees, shown],
  );
  const passing = ranked.filter(
    (e) => skillLevelOf(e, shown!) >= needed,
  ).length;

  // The people a first-time visitor needs named: the strongest, and the one to
  // develop when they are not the same person.
  const tags = useMemo(() => {
    if (!shown || !ranked.length || space < 520) return [];
    const top = ranked[0];
    const grow = personToGrow(shown, employees);
    const list = [
      {
        person: top,
        grow: grow?.id === top.id && skillLevelOf(top, shown) < needed,
      },
    ];
    if (grow && grow.id !== top.id && skillLevelOf(grow, shown) < needed)
      list.push({ person: grow, grow: true });
    return list;
  }, [shown, ranked, employees, needed, space]);

  // Tags sit above the dots, each joined to its person by a thin line. Two tags
  // share a row when the right one can open rightwards; otherwise they stack,
  // both opening leftwards, the right one higher so the lines never cross.
  const xOf = (id: string) => levelled?.spots.get(id)?.x ?? 0;
  const rightmost =
    tags.length === 2
      ? Math.max(xOf(tags[0].person.id), xOf(tags[1].person.id))
      : 0;
  const lanes =
    tags.length < 2 ? tags.length : space - rightmost >= 280 ? 1 : 2;
  const headroom = lanes * 38;
  const without = employees.length - ranked.length;

  // Reading order for the arrow keys: strongest first, or by department.
  const order = useMemo(
    () =>
      shown
        ? [...ranked, ...employees.filter((e) => !ranked.includes(e))]
        : [...employees],
    [shown, ranked, employees],
  );

  const choices = useMemo(() => {
    const urgent = [
      ...health.criticalSkillGaps.map((g) => g.skillId),
      ...health.atRiskSkills.filter((s) => s.urgent).map((s) => s.skillId),
    ];
    const others = health.demand.map((d) => d.skillId);
    const list = [...new Set([...urgent, ...others])].slice(0, 4);
    return list;
  }, [health]);

  const person = employees.find((e) => e.id === active) ?? null;
  const spot = person ? layout.spots.get(person.id) : undefined;
  const linked = useMemo(
    () =>
      active
        ? new Set(
            edges
              .filter((e) => e.a === active || e.b === active)
              .flatMap((e) => [e.a, e.b]),
          )
        : null,
    [active, edges],
  );

  const move = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    const next = (cursor + step + order.length) % order.length;
    setCursor(next);
    field.current
      ?.querySelector<HTMLElement>(`[data-person="${order[next].id}"]`)
      ?.focus();
  };

  return (
    <section
      aria-labelledby="skill-map"
      className="on-brand overflow-hidden rounded-stage bg-brand p-5 text-on-brand @2xl:p-7"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="skill-map" className="text-section leading-tight font-semibold">
          {shown ? skillName(shown) : t("map.title")}
        </h2>
        <p className="text-small text-brand-muted" aria-live="polite">
          <NumericText>
            {!shown
              ? t("map.hint")
              : wanted === undefined
                ? t("map.idle", { count: passing, level: needed.toFixed(1) })
                : passing
                  ? t("map.pass", { count: passing })
                  : t("map.nobody")}
          </NumericText>
        </p>
      </div>

      <div
        role="group"
        aria-label={t("map.pick")}
        className="mt-4 flex flex-wrap gap-2"
      >
        <Chip pressed={skill === null} onClick={() => onSkill(null)}>
          {t("map.all")}
        </Chip>
        {choices.map((id) => (
          <Chip key={id} pressed={skill === id} onClick={() => onSkill(id)}>
            {skillName(id)}
          </Chip>
        ))}
        <label
          className={cn(
            "relative inline-flex items-center rounded-full",
            skill && !choices.includes(skill)
              ? "bg-accent text-on-accent"
              : "bg-brand-raised text-on-brand",
          )}
        >
          <span className="sr-only">{t("map.more")}</span>
          <select
            value={skill && !choices.includes(skill) ? skill : ""}
            onChange={(e) =>
              onSkill((e.target.value || null) as SkillId | null)
            }
            className="h-11 max-w-52 appearance-none rounded-full bg-transparent pr-10 pl-5 text-small font-semibold"
          >
            <option value="" disabled className="bg-panel text-text">
              {t("map.more")}
            </option>
            {SKILLS.filter((s) => !choices.includes(s.id)).map((s) => (
              <option key={s.id} value={s.id} className="bg-panel text-text">
                {s.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            aria-hidden
            className="pointer-events-none absolute right-4"
          />
        </label>
      </div>

      <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-micro text-brand-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid size-5 place-items-center overflow-hidden rounded-full bg-dot text-[0.625rem] font-semibold text-on-brand"
          >
            {photoOf(employees[0]?.id) ? (
              <Portrait src={photoOf(employees[0]?.id)!} />
            ) : (
              initialOf(name(employees[0] ?? { name: "ก", nameLatin: "K" }))
            )}
          </span>
          <NumericText>{t("map.legend.dot")}</NumericText>
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-5 rounded-full bg-dot ring-2 ring-amber ring-offset-1 ring-offset-brand"
          />
          <NumericText>{t("map.legend.over")}</NumericText>
        </li>
        <li>{t(coarse ? "map.legend.tap" : "map.legend.hover")}</li>
      </ul>

      <div
        ref={field}
        className="relative mt-4 transition-[height,margin] duration-500 ease-out"
        style={{
          height: layout.height,
          marginTop: shown ? 16 + headroom : undefined,
        }}
        onPointerLeave={() => !coarse && setActive(null)}
        onClick={() => coarse && setActive(null)}
      >
        {/* Who shares a skill with whom, while people stand with their department. */}
        <svg
          aria-hidden
          width={space}
          height={grouped.height}
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-200",
            shown && "opacity-0",
          )}
        >
          {edges.map((edge) => {
            const a = grouped.spots.get(edge.a)!;
            const b = grouped.spots.get(edge.b)!;
            const lit = edge.a === active || edge.b === active;
            return (
              <line
                key={`${edge.a}-${edge.b}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="var(--color-accent)"
                strokeWidth={lit ? 1.5 : 1}
                opacity={lit ? 0.75 : active ? 0.02 : 0.07}
              />
            );
          })}
        </svg>

        {grouped.labels.map((label) => (
          <Link
            key={label.text}
            to={`/employees?department=${label.text}`}
            tabIndex={shown ? -1 : undefined}
            className={cn(
              "absolute -translate-1/2 rounded-full px-3 py-1 text-small font-semibold text-brand-muted transition-[opacity,color] duration-200 hover:text-on-brand",
              shown && "pointer-events-none opacity-0",
            )}
            style={{ left: label.x, top: label.y }}
          >
            {label.text}
          </Link>
        ))}

        {shown && levelled ? (
          <div
            aria-hidden
            className="animate-[rise_300ms_var(--ease-out)_200ms_both]"
          >
            <div
              className="absolute right-0 rounded-r-xl bg-accent/8"
              style={{
                left: levelX(needed, space),
                top: 32,
                height: levelled.baseline - 32,
              }}
            />
            <div
              className="absolute w-0.5 bg-accent"
              style={{
                left: levelX(needed, space) - 1,
                top: 32,
                height: levelled.baseline - 32,
              }}
            />
            <p
              className="num absolute top-0 text-small font-semibold whitespace-nowrap text-accent"
              style={{ right: Math.max(0, space - levelX(needed, space) - 60) }}
            >
              {t(wanted === undefined ? "map.lead" : "map.need", {
                level: needed.toFixed(1),
              })}
            </p>
            <div
              className="absolute inset-x-0 h-px bg-on-brand/25"
              style={{ top: levelled.baseline }}
            />
            {[0, 1, 2, 3, 4, 5].map((level) => (
              <span
                key={level}
                className="num absolute -translate-x-1/2 text-micro text-brand-muted"
                style={{
                  left: levelX(level, space),
                  top: levelled.baseline + 6,
                }}
              >
                {level}
              </span>
            ))}
            <p
              className="absolute right-0 text-micro text-brand-muted"
              style={{ top: levelled.baseline + 34 }}
            >
              <NumericText>{t("map.axis")}</NumericText>
            </p>
            {passing === 0 ? (
              <p
                className="absolute px-3 text-center text-small leading-snug font-semibold text-accent"
                style={{
                  left: levelX(needed, space),
                  width: space - levelX(needed, space),
                  top: levelled.baseline - 56,
                }}
              >
                {t("map.empty")}
              </p>
            ) : null}
            {without ? (
              <p
                className="absolute left-0 text-micro text-brand-muted"
                style={{ top: levelled.baseline + 34 }}
              >
                <NumericText>{t("map.none", { count: without })}</NumericText>
              </p>
            ) : null}
          </div>
        ) : null}

        <div
          role="group"
          aria-label={t("constellation.label", { count: employees.length })}
          onKeyDown={move}
        >
          {order.map((e, index) => {
            const at = layout.spots.get(e.id)!;
            const level = shown ? skillLevelOf(e, shown) : 0;
            const pass = shown !== null && level >= needed;
            const dimmed =
              !shown && linked !== null && !linked.has(e.id) && e.id !== active;
            const photo = photoOf(e.id);
            return (
              <button
                key={e.id}
                data-person={e.id}
                tabIndex={index === Math.min(cursor, order.length - 1) ? 0 : -1}
                aria-label={`${name(e)}, ${e.title}${shown ? `, ${level.toFixed(1)}` : ""}`}
                onPointerEnter={() => !coarse && setActive(e.id)}
                onFocus={() => {
                  setCursor(index);
                  if (!coarse) setActive(e.id);
                }}
                onBlur={() => !coarse && setActive(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  // A finger cannot hover, so the first tap says who this is.
                  if (coarse && active !== e.id) {
                    setActive(e.id);
                    return;
                  }
                  carryAvatar(
                    event.currentTarget.firstElementChild as HTMLElement,
                  );
                  navigate(`/employees/${e.id}`);
                }}
                className={cn(
                  "absolute top-0 left-0 animate-[dot-in_420ms_var(--ease-out)_backwards] rounded-full transition-[transform,opacity] duration-600 ease-out",
                  e.id === active && "z-10",
                )}
                style={{
                  width: layout.dot,
                  height: layout.dot,
                  transform: `translate(${at.x - layout.dot / 2}px, ${at.y - layout.dot / 2}px) scale(${at.scale})`,
                  opacity: dimmed ? 0.25 : 1,
                  // On arrival the dots sweep in along the scale, without moving the page.
                  animationDelay: `${Math.round((at.x / space) * 360)}ms`,
                }}
              >
                <span
                  data-avatar
                  className={cn(
                    "grid size-full place-items-center overflow-hidden rounded-full text-small leading-none font-semibold transition-[background-color,color,scale,filter] duration-200",
                    // A cut-out face stands on the map itself, with no disc behind it.
                    photo
                      ? "bg-transparent"
                      : pass
                        ? "bg-on-brand text-brand"
                        : shown && level === 0
                          ? "bg-brand-raised text-brand-muted"
                          : shown
                            ? "bg-dot text-on-brand"
                            : "bg-accent text-on-accent",
                    // A face hides the fill colour, so the same states are told by ring and tone.
                    photo && pass && "ring-2 ring-on-brand",
                    photo && shown && level === 0 && "opacity-60 grayscale",
                    e.id === active && "scale-120",
                    spotlight === e.id &&
                      "scale-125 ring-4 ring-accent ring-offset-2 ring-offset-brand",
                    tags.some((tag) => tag.grow && tag.person.id === e.id) &&
                      shown &&
                      "ring-2 ring-accent ring-offset-2 ring-offset-brand",
                    isOverloaded(e) &&
                      "ring-2 ring-amber ring-offset-2 ring-offset-brand",
                  )}
                >
                  {photo ? <Portrait src={photo} /> : initialOf(name(e))}
                </span>
              </button>
            );
          })}
        </div>

        {shown && levelled
          ? tags.map(({ person: who, grow }) => {
              const at = levelled.spots.get(who.id);
              if (!at) return null;
              const level = skillLevelOf(who, shown);
              const short = round1(needed - level);
              const lineX = levelX(needed, space);
              const isRight = tags.length === 2 && at.x === rightmost;
              const anchor =
                tags.length === 1
                  ? "center"
                  : lanes === 1 && isRight
                    ? "left"
                    : "right";
              const lane = -headroom + 19 + (lanes === 2 && !isRight ? 38 : 0);
              return (
                <div
                  key={who.id}
                  aria-hidden
                  className="pointer-events-none animate-[rise_400ms_var(--ease-out)_500ms_both]"
                >
                  {grow && short > 0 ? (
                    <div
                      className="absolute border-t-2 border-dashed border-accent/70"
                      style={{
                        left: at.x + layout.dot / 2 + 2,
                        width: Math.max(0, lineX - at.x - layout.dot / 2 - 4),
                        top: at.y,
                      }}
                    />
                  ) : null}
                  <div
                    className={cn(
                      "absolute w-px",
                      grow ? "bg-accent/70" : "bg-on-brand/50",
                    )}
                    style={{
                      left: at.x,
                      top: lane,
                      height: Math.max(0, at.y - layout.dot / 2 - lane),
                    }}
                  />
                  <div
                    className={cn(
                      "absolute z-10 rounded-full px-3 py-1 text-micro leading-tight font-semibold whitespace-nowrap shadow-float",
                      grow ? "bg-accent text-on-accent" : "bg-panel text-text",
                    )}
                    style={{
                      left:
                        anchor === "right"
                          ? undefined
                          : anchor === "left"
                            ? at.x - 14
                            : Math.min(Math.max(at.x, 110), space - 110),
                      right:
                        anchor === "right"
                          ? Math.max(0, space - at.x - 14)
                          : undefined,
                      top: lane,
                      transform:
                        anchor === "center"
                          ? "translate(-50%, -50%)"
                          : "translateY(-50%)",
                    }}
                  >
                    <NumericText>
                      {`${name(who)} · ${
                        short > 0
                          ? t(grow ? "map.tag.grow" : "map.tag.short", {
                              gap: short.toFixed(1),
                            })
                          : t("map.tag.best")
                      }${isOverloaded(who) ? ` · ${t("map.tag.over")}` : ""}`}
                    </NumericText>
                  </div>
                </div>
              );
            })
          : null}

        {person && spot ? (
          <div
            className={cn(
              "absolute z-20 w-max max-w-60 rounded-field bg-panel px-4 py-3 text-text shadow-float",
              !coarse && "pointer-events-none",
            )}
            style={{
              left: Math.min(Math.max(spot.x, 120), Math.max(120, space - 120)),
              top: spot.y,
              transform:
                spot.y > 130
                  ? `translate(-50%, calc(-100% - ${layout.dot * 0.8}px))`
                  : `translate(-50%, ${layout.dot * 0.8}px)`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-small font-semibold">{name(person)}</p>
            <p className="text-micro text-haze">
              {person.title} · {person.department}
            </p>
            <p
              className={cn(
                "mt-1 text-micro",
                isOverloaded(person) ? "text-warn" : "text-haze",
              )}
            >
              <NumericText>
                {`${shown ? `${skillName(shown)} ${skillLevelOf(person, shown).toFixed(1)} · ` : ""}${t("ask.load", { workload: person.workload })}`}
              </NumericText>
            </p>
            {!shown && linked ? (
              <p className="text-micro text-haze">
                <NumericText>
                  {t("map.shares", { count: Math.max(0, linked.size - 1) })}
                </NumericText>
              </p>
            ) : null}
            {coarse ? (
              <Link
                to={`/employees/${person.id}`}
                className="mt-2 flex min-h-11 items-center justify-center rounded-full bg-signal px-4 text-small font-semibold text-on-signal"
              >
                {t("constellation.viewProfile")}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      {shown && ranked.length ? (
        <h3 className="mt-6 text-small font-semibold text-brand-muted">
          {t("map.closest")}
        </h3>
      ) : null}
      {shown && ranked.length ? (
        <ol className="mt-2 grid gap-x-8 border-t border-on-brand/20 pt-2 @2xl:grid-cols-3">
          {ranked.slice(0, 3).map((e) => (
            <li key={e.id}>
              <Link
                to={`/employees/${e.id}`}
                className="-mx-2 flex min-h-14 items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-brand-raised"
              >
                <span className="min-w-0">
                  <span className="block truncate text-body font-semibold">
                    {name(e)}
                  </span>
                  <span
                    className={cn(
                      "block text-micro",
                      isOverloaded(e) ? "text-amber" : "text-brand-muted",
                    )}
                  >
                    <NumericText>
                      {t("ask.load", { workload: e.workload })}
                    </NumericText>
                  </span>
                </span>
                <span className="num text-title font-semibold">
                  {skillLevelOf(e, shown).toFixed(1)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-micro text-brand-muted">
        {shown ? null : (
          <span>
            <NumericText>{t("map.lines")}</NumericText>
          </span>
        )}
      </p>
    </section>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        "min-h-11 rounded-full px-5 text-small font-semibold transition-[background-color,color,scale] duration-150 active:scale-[0.97]",
        pressed
          ? "bg-accent text-on-accent"
          : "bg-brand-raised text-on-brand hover:bg-dot",
      )}
    >
      {children}
    </button>
  );
}
