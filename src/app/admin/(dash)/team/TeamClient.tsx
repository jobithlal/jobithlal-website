"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveTeam } from "@/app/admin/actions/team";
import { Btn, Card, EyeToggle, Input, useActionForm } from "@/components/admin/kit";
import { MediaField, type PickedMedia } from "@/components/admin/MediaPicker";

type Member = { id: string | null; key: string; name: string; role: string; focal: string; visible: boolean; photo: PickedMedia };

export function TeamClient({
  initial,
  canEdit,
  storageReady,
}: {
  initial: Omit<Member, "key">[];
  canEdit: boolean;
  storageReady: boolean;
}) {
  const [rows, setRows] = useState<Member[]>(() => initial.map((m) => ({ ...m, key: m.id ?? crypto.randomUUID() })));
  const { formProps, pending, errors } = useActionForm(saveTeam, { trackDirty: true });
  const patch = (i: number, p: Partial<Member>) => setRows((a) => a.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((a) => {
      const b = [...a];
      [b[i], b[i + d]] = [b[i + d], b[i]];
      return b;
    });

  return (
    <form {...formProps} className="space-y-6">
      <fieldset disabled={!canEdit} className="min-w-0 space-y-4">
        {rows.length === 0 && <Card title="No team members yet">Add the first person below.</Card>}
        <ol className="space-y-4">
          {rows.map((m, i) => (
            <li key={m.key} className={`rounded-xl border bg-card p-4 ${m.visible ? "border-line" : "border-dashed border-line opacity-70"}`}>
              {m.id && <input type="hidden" name={`members.${i}.id`} value={m.id} />}
              <input type="hidden" name={`members.${i}.visible`} value={m.visible ? "true" : "false"} />
              <div className="mb-3 flex items-center gap-2">
                <span className="font-display text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>
                <span className="truncate text-sm font-semibold">{m.name || "New person"}</span>
                <span className="ml-auto flex items-center gap-1">
                  <EyeToggle hidden={!m.visible} label={m.name || `person ${i + 1}`} onChange={(h) => patch(i, { visible: !h })} />
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Move ${m.name || "person"} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" />
                  </Btn>
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Move ${m.name || "person"} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" />
                  </Btn>
                  <Btn type="button" variant="ghost" className="h-8 px-2" aria-label={`Remove ${m.name || "person"}`} onClick={() => setRows((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </Btn>
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-[minmax(0,15rem)_1fr]">
                <MediaField label="Photo" name={`members.${i}.photo`} value={m.photo} accept="IMAGE" storageReady={storageReady} hint="Portrait (2:3 or 4:5) works best." />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Name" name={`members.${i}.name`} value={m.name} onChange={(e) => patch(i, { name: e.target.value })} errors={errors[`members.${i}.name`]} />
                  <Input
                    label="Photo focus"
                    name={`members.${i}.focal`}
                    value={m.focal}
                    onChange={(e) => patch(i, { focal: e.target.value })}
                    errors={errors[`members.${i}.focal`]}
                    hint='Which part stays in view, e.g. "50% 30%" (left/top).'
                  />
                  <Input
                    className="sm:col-span-2"
                    label="Role"
                    name={`members.${i}.role`}
                    value={m.role}
                    onChange={(e) => patch(i, { role: e.target.value })}
                    errors={errors[`members.${i}.role`]}
                    hint="Separate titles with | — e.g. Founder | Creative Director"
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <Btn
          type="button"
          onClick={() => setRows((a) => [...a, { id: null, key: crypto.randomUUID(), name: "", role: "", focal: "50% 30%", visible: true, photo: null }])}
        >
          <Plus className="size-4" aria-hidden /> Add person
        </Btn>
      </fieldset>
      {canEdit && (
        <div className="sticky bottom-4 z-10 flex justify-end">
          <Btn type="submit" variant="primary" disabled={pending} className="shadow-xl">
            {pending ? "Saving…" : "Save team"}
          </Btn>
        </div>
      )}
    </form>
  );
}
