/** Schedule event kinds, their filters and colours. */
export type Kind = "interview" | "deadline" | "followup" | "task";

export type HuntEvent = {
  id: number;
  job_id: number | null;
  title: string;
  kind: Kind;
  starts_at: string;
  ends_at: string;
  confirmed: number;
  notes: string;
  company: string | null;
};

export const FILTERS: { id: Kind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "interview", label: "Interviews" },
  { id: "deadline", label: "Deadlines" },
  { id: "followup", label: "Follow-ups" },
  { id: "task", label: "Tasks" },
];

export const KIND_LABEL: Record<Kind, string> = { interview: "Interview", deadline: "Deadline", followup: "Follow-up", task: "Task" };

/** One colour per kind, so the week reads at a glance. */
export const KIND_TONE: Record<Kind, string> = {
  interview: "bg-[#cfd5f7]",
  deadline: "bg-[#fde8c8]",
  followup: "bg-[#d2f4dc]",
  task: "bg-[#dcf0fb]",
};
