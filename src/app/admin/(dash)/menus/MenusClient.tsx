"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, RotateCcw, Trash2 } from "lucide-react";
import { resetMenus, saveMenus } from "@/app/admin/actions/menus";
import { Btn, Card, ConfirmButton, EyeToggle, Input, Select, useActionForm, useToast } from "@/components/admin/kit";

export type MenuRow = { label: string; href: string; visible: boolean; newTab: boolean; heroSide: "left" | "right" | "none"; dropdown: boolean };
type Keyed = MenuRow & { key: string };
export type CtaRow = { label: string; href: string; visible: boolean; newTab: boolean };

const keyed = (rows: MenuRow[]): Keyed[] => rows.map((r) => ({ ...r, key: crypto.randomUUID() }));
const blank = (): Keyed => ({ key: crypto.randomUUID(), label: "", href: "", visible: true, newTab: false, heroSide: "left", dropdown: false });

const HERO_SIDES = [
  { value: "left", label: "Left pill" },
  { value: "right", label: "Right pill" },
  { value: "none", label: "Not in hero" },
];

function LinkList({
  group,
  rows,
  setRows,
  errors,
  max,
}: {
  group: "header" | "footer";
  rows: Keyed[];
  setRows: React.Dispatch<React.SetStateAction<Keyed[]>>;
  errors: Record<string, string[] | undefined>;
  max: number;
}) {
  const patch = (i: number, p: Partial<MenuRow>) => setRows((a) => a.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((a) => {
      const b = [...a];
      [b[i], b[i + d]] = [b[i + d], b[i]];
      return b;
    });
  return (
    <div className="space-y-3">
      {rows.length === 0 && <p className="text-sm text-muted">No links yet — add the first one below.</p>}
      <ol className="space-y-3">
        {rows.map((r, i) => {
          const name = (f: string) => `${group}.${i}.${f}`;
          const label = r.label || `link ${i + 1}`;
          return (
            <li key={r.key} className={`rounded-xl border bg-bg/40 p-3 ${r.visible ? "border-line" : "border-dashed border-line opacity-70"}`}>
              <input type="hidden" name={name("visible")} value={r.visible ? "true" : "false"} />
              <input type="hidden" name={name("newTab")} value={r.newTab ? "true" : "false"} />
              {group === "header" && <input type="hidden" name={name("dropdown")} value={r.dropdown ? "true" : "false"} />}
              <div className="flex flex-wrap items-end gap-3">
                <span className="mb-2.5 w-6 shrink-0 font-display text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>
                <Input
                  className="min-w-[9rem] flex-1"
                  label="Text"
                  name={name("label")}
                  value={r.label}
                  maxLength={40}
                  onChange={(e) => patch(i, { label: e.target.value })}
                  errors={errors[name("label")]}
                />
                <Input
                  className="min-w-[12rem] flex-[2]"
                  label="Link"
                  name={name("href")}
                  value={r.href}
                  list="menu-link-suggestions"
                  placeholder="/team, /#services or https://…"
                  onChange={(e) => patch(i, { href: e.target.value })}
                  errors={errors[name("href")]}
                />
                {group === "header" && (
                  <Select
                    className="w-36"
                    label="Homepage hero"
                    name={name("heroSide")}
                    value={r.heroSide}
                    options={HERO_SIDES}
                    onChange={(e) => patch(i, { heroSide: e.target.value as MenuRow["heroSide"] })}
                  />
                )}
                <span className="mb-1 ml-auto flex items-center gap-1">
                  <EyeToggle hidden={!r.visible} label={label} onChange={(h) => patch(i, { visible: !h })} />
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </Btn>
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Move ${label} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </Btn>
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Remove ${label}`} onClick={() => setRows((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </Btn>
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 pl-9 text-xs text-fg-2">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="checkbox" className="accent-[var(--color-accent)]" checked={r.newTab} onChange={(e) => patch(i, { newTab: e.target.checked })} />
                  Open in a new tab
                </label>
                {group === "header" && (
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input type="checkbox" className="accent-[var(--color-accent)]" checked={r.dropdown} onChange={(e) => patch(i, { dropdown: e.target.checked })} />
                    Show the services list as a dropdown
                  </label>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Btn type="button" disabled={rows.length >= max} onClick={() => setRows((a) => [...a, blank()])}>
        <Plus className="size-4" aria-hidden /> Add link
      </Btn>
    </div>
  );
}

export function MenusClient({
  header,
  footer,
  cta,
  defaults,
  suggestions,
  usingDefaults,
  canEdit,
}: {
  header: MenuRow[];
  footer: MenuRow[];
  cta: CtaRow;
  defaults: { header: MenuRow[]; footer: MenuRow[]; cta: CtaRow };
  suggestions: { href: string; label: string }[];
  usingDefaults: boolean;
  canEdit: boolean;
}) {
  const [h, setH] = useState(() => keyed(header));
  const [f, setF] = useState(() => keyed(footer));
  const [c, setC] = useState(cta);
  const toast = useToast();
  const { formProps, pending, errors } = useActionForm(saveMenus, { trackDirty: true });

  return (
    <form {...formProps} className="space-y-6">
      <datalist id="menu-link-suggestions">
        {suggestions.map((s) => (
          <option key={s.href} value={s.href}>
            {s.label}
          </option>
        ))}
      </datalist>
      {usingDefaults && (
        <p className="rounded-xl border border-line bg-card px-4 py-3 text-sm text-fg-2">
          The website is showing its built-in menus. Edit them below and save to take control.
        </p>
      )}
      <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
        <Card
          title="Header menu"
          description="The main menu at the top of every page and in the mobile menu. On the homepage the links sit in two pills either side of the hero — choose which pill for each link."
        >
          <LinkList group="header" rows={h} setRows={setH} errors={errors} max={12} />
        </Card>

        <Card title="Header button" description="The highlighted button at the right of the header, in the mobile menu and in the homepage hero.">
          <input type="hidden" name="cta.visible" value={c.visible ? "true" : "false"} />
          <input type="hidden" name="cta.newTab" value={c.newTab ? "true" : "false"} />
          <div className="flex flex-wrap items-end gap-3">
            <Input className="min-w-[10rem] flex-1" label="Text" name="cta.label" value={c.label} maxLength={30} onChange={(e) => setC({ ...c, label: e.target.value })} errors={errors["cta.label"]} />
            <Input
              className="min-w-[12rem] flex-[2]"
              label="Link"
              name="cta.href"
              value={c.href}
              list="menu-link-suggestions"
              onChange={(e) => setC({ ...c, href: e.target.value })}
              errors={errors["cta.href"]}
            />
            <span className="mb-1">
              <EyeToggle hidden={!c.visible} label="the header button" onChange={(hid) => setC({ ...c, visible: !hid })} />
            </span>
          </div>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-fg-2">
            <input type="checkbox" className="accent-[var(--color-accent)]" checked={c.newTab} onChange={(e) => setC({ ...c, newTab: e.target.checked })} />
            Open in a new tab
          </label>
        </Card>

        <Card title="Footer menu" description='The "Navigate" column in the footer. Services and social links are listed automatically.'>
          <LinkList group="footer" rows={f} setRows={setF} errors={errors} max={20} />
        </Card>
      </fieldset>

      {canEdit && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-2">
          <Btn
            type="button"
            variant="ghost"
            className="bg-card shadow-xl"
            onClick={() => {
              setH(keyed(defaults.header));
              setF(keyed(defaults.footer));
              setC(defaults.cta);
              toast({ tone: "success", text: "Default menus loaded. Save to publish them." });
            }}
          >
            <RotateCcw className="size-4" aria-hidden /> Load defaults
          </Btn>
          {!usingDefaults && (
            <ConfirmButton
              label="Reset menus"
              title="Go back to the built-in menus?"
              body="Your saved header, footer and button links are deleted and the website shows its built-in menus again."
              confirmLabel="Reset"
              className="shadow-xl"
              onConfirm={async () => {
                const r = await resetMenus();
                toast(r.ok ? { tone: "success", text: r.message ?? "Reset." } : { tone: "error", text: r.error });
                if (r.ok) window.location.reload();
              }}
            />
          )}
          <a href="/" target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-card px-3 text-sm text-fg-2 shadow-xl hover:text-fg">
            View site <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <Btn type="submit" variant="primary" disabled={pending} className="shadow-xl">
            {pending ? "Saving…" : "Save menus"}
          </Btn>
        </div>
      )}
    </form>
  );
}
