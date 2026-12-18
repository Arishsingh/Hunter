"use client";

import { Building2 } from "lucide-react";
import { ago, Btn, CompanyMark, Empty, ErrorNote, Loading, SectionHeader, StageBadge, useApi, useNav } from "../client";

type Company = { name: string; lastActivity: string; jobs: { id: number; title: string; status: string; stage: string | null }[] };

export function CompaniesSection() {
  const nav = useNav();
  const list = useApi<Company[]>("/api/companies");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader title="Companies" sub="Every company you've saved a job at, with where each application stands." />
      {list.error ? (
        <ErrorNote text={list.error} retry={list.reload} />
      ) : list.loading ? (
        <Loading />
      ) : !list.data!.length ? (
        <Empty icon={<Building2 className="size-5" />} title="No companies yet" text="Companies appear here as you save jobs.">
          <Btn onClick={() => nav.go("jobs")}>Add a job</Btn>
        </Empty>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto border-t border-zinc-100 p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.data!.map((c) => (
              <section key={c.name} className="rounded-2xl border border-zinc-200/80 p-4" data-testid="company">
                <div className="mb-3 flex items-center gap-3">
                  <CompanyMark name={c.name} className="size-10 text-[15px]" />
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-medium text-zinc-950">{c.name}</h2>
                    <p className="text-[12px] text-zinc-400">
                      {c.jobs.length} job{c.jobs.length > 1 ? "s" : ""} · {ago(c.lastActivity)}
                    </p>
                  </div>
                </div>
                <ul className="flex flex-col gap-1">
                  {c.jobs.map((j) => (
                    <li key={j.id}>
                      <button type="button" onClick={() => nav.go("jobs", j.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-zinc-50">
                        <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-700">{j.title}</span>
                        {j.stage ? <StageBadge stage={j.stage} /> : <span className="text-[11.5px] text-zinc-400 capitalize">{j.status}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
