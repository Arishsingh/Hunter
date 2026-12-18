"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Check, CircleDashed, Pencil, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, Empty, ErrorNote, Field, inputCls, Loading, SectionHeader, send, useApi } from "../client";

export type Fact = { id: number; category: string; label: string; value: string; confirmed: number; updated_at: string };

export const CATEGORY_LABEL: Record<string, string> = {
  work_rights: "Work rights",
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  location: "Location",
  availability: "Availability",
  salary: "Salary",
  links: "Links",
  other: "Other",
};

/** Common facts to start from: one click fills the form. */
const SUGGESTIONS: { category: string; label: string; placeholder: string }[] = [
  { category: "work_rights", label: "Right to work", placeholder: "e.g. EU citizen, no sponsorship needed" },
  { category: "experience", label: "Years of experience", placeholder: "e.g. 6 years in product design" },
  { category: "availability", label: "Notice period", placeholder: "e.g. 4 weeks" },
  { category: "location", label: "Where I can work", placeholder: "e.g. Remote in the EU, or on-site in Berlin" },
  { category: "salary", label: "Salary expectation", placeholder: "e.g. €80–90k" },
  { category: "skills", label: "Main skills", placeholder: "e.g. Figma, prototyping, design systems" },
  { category: "education", label: "Degree", placeholder: "e.g. BA Interaction Design, 2018" },
  { category: "links", label: "Portfolio", placeholder: "e.g. https://…" },
];

type Draft = { id?: number; category: string; label: string; value: string; confirmed: boolean; placeholder?: string };

export function FactsSection() {
  const { data, error, loading, reload } = useApi<Fact[]>("/api/facts");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const body = { category: draft.category, label: draft.label, value: draft.value, confirmed: draft.confirmed };
      if (draft.id) await send("PATCH", `/api/facts/${draft.id}`, body);
      else await send("POST", "/api/facts", body);
      toast.success(draft.id ? "Fact updated" : "Fact saved");
      setDraft(null);
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (f: Fact) => {
    try {
      await send("PATCH", `/api/facts/${f.id}`, { confirmed: !f.confirmed });
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const remove = async (f: Fact) => {
    if (!confirm(`Delete "${f.label}"? Requirements backed by it will lose their evidence.`)) return;
    try {
      await send("DELETE", `/api/facts/${f.id}`);
      toast.success("Fact deleted");
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const used = new Set((data ?? []).map((f) => f.label.toLowerCase()));
  const open = (d: Draft) => setDraft(d);
  const groups = Object.keys(CATEGORY_LABEL)
    .map((c) => ({ c, items: (data ?? []).filter((f) => f.category === c) }))
    .filter((g) => g.items.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader title="Your facts" sub="Everything Hunter writes for you comes from here. Only confirmed facts count as evidence.">
        <Btn onClick={() => open({ category: "experience", label: "", value: "", confirmed: true })}>
          <Plus className="size-4" /> Add a fact
        </Btn>
      </SectionHeader>

      <div className="min-h-0 flex-1 overflow-auto px-5 pb-8 sm:px-8">
        {error ? (
          <ErrorNote text={error} retry={reload} />
        ) : loading ? (
          <Loading />
        ) : (
          <>
            {SUGGESTIONS.some((s) => !used.has(s.label.toLowerCase())) && (
              <div className="mb-6 rounded-2xl border border-dashed border-zinc-200 p-4">
                <p className="mb-3 text-[12.5px] text-zinc-500">{data!.length ? "Worth adding:" : "Start with the facts employers ask about most:"}</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.filter((s) => !used.has(s.label.toLowerCase())).map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => open({ category: s.category, label: s.label, value: "", confirmed: true, placeholder: s.placeholder })}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1.5 text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-200"
                    >
                      <Plus className="size-3.5" /> {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!data!.length ? (
              <Empty icon={<BadgeCheck className="size-5" />} title="No facts yet" text="Add the true, checkable things about you. Hunter only builds applications from facts you've confirmed." />
            ) : (
              <div className="flex flex-col gap-7">
                {groups.map(({ c, items }) => (
                  <section key={c}>
                    <h2 className="mb-2.5 text-[12px] font-medium tracking-wide text-zinc-500 uppercase">{CATEGORY_LABEL[c]}</h2>
                    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200/80">
                      {items.map((f) => (
                        <li key={f.id} className="group flex items-start gap-3 bg-white px-4 py-3.5" data-testid="fact">
                          <button
                            type="button"
                            onClick={() => toggle(f)}
                            title={f.confirmed ? "Confirmed: click to mark unconfirmed" : "Not confirmed: click to confirm"}
                            aria-label={f.confirmed ? `Unconfirm ${f.label}` : `Confirm ${f.label}`}
                            className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", f.confirmed ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-400")}
                          >
                            {f.confirmed ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-medium text-zinc-900">
                              {f.label}
                              {!f.confirmed && <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">Not confirmed</span>}
                            </p>
                            <p className="mt-0.5 text-[13.5px] break-words whitespace-pre-wrap text-zinc-600">{f.value}</p>
                          </div>
                          <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                            <button type="button" aria-label={`Edit ${f.label}`} onClick={() => open({ id: f.id, category: f.category, label: f.label, value: f.value, confirmed: !!f.confirmed })} className="grid size-8 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900">
                              <Pencil className="size-3.5" />
                            </button>
                            <button type="button" aria-label={`Delete ${f.label}`} onClick={() => remove(f)} className="grid size-8 place-items-center rounded-full text-zinc-500 hover:bg-red-50 hover:text-red-600">
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit fact" : "Add a fact"}</DialogTitle>
            <DialogDescription>Keep it true and specific. You can link it to job requirements later.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <Field label="Category">
                <select className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                  {Object.entries(CATEGORY_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Label">
                <input className={inputCls} value={draft.label} maxLength={80} required autoFocus={!draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="e.g. Notice period" />
              </Field>
              <Field label="The fact">
                <textarea className={cn(inputCls, "min-h-24")} value={draft.value} maxLength={2000} required autoFocus={!!draft.label} onChange={(e) => setDraft({ ...draft, value: e.target.value })} placeholder={draft.placeholder ?? "Write it as you'd say it to an employer"} />
              </Field>
              <label className="flex items-center gap-2 text-[13px] text-zinc-700">
                <input type="checkbox" className="size-4 accent-[#2563eb]" checked={draft.confirmed} onChange={(e) => setDraft({ ...draft, confirmed: e.target.checked })} />
                I confirm this is true
              </label>
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" onClick={() => setDraft(null)}>
                  <X className="size-4" /> Cancel
                </Btn>
                <Btn type="submit" disabled={busy}>
                  {busy ? "Saving…" : "Save fact"}
                </Btn>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
