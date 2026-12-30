export type Writing = {
  title: string;
  /** ISO date, for example "2027-03-14". */
  date: string;
  href: string;
  /** Optional label such as "Essay" or "Talk". */
  kind?: string;
};

/** Newest first. The section and its nav link stay hidden while this is empty. */
export const writing: Writing[] = [];
