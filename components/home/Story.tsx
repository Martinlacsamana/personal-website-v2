import { Fragment } from "react";
import type { Prose } from "@/content/accomplishments";
import { runs } from "@/lib/highlights";

/** A story's copy, with its figures set a little brighter inside the sentence. */
export function Story({ text }: { text: Prose }) {
  return runs(text).map((run, i) => (run.figure ? <strong key={i} className="story-figure">{run.text}</strong> : <Fragment key={i}>{run.text}</Fragment>));
}

export const Points = ({ points }: { points?: Prose[] }) =>
  points?.length ? <ul className="card-points">{points.map((p) => <li key={p}><Story text={p} /></li>)}</ul> : null;
