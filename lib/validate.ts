import { accomplishments, desktopLayout, type CardImage } from "@/content/accomplishments";
import { experience } from "@/content/experience";
import { writing } from "@/content/writing";
import { rolesOf } from "./experience";
import { sketch } from "./mosaic";
import { youtubeId } from "./video";

const POSITION = /^((\d+(\.\d+)?%|-?\d+(\.\d+)?(px|r?em)|left|right|top|bottom|center) ?){1,4}$/;
const PERIOD = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

/** Fails the build with a readable message when a content file has a mistake. */
export function validateContent() {
  const problems: string[] = [];
  const unique = (file: string, ids: string[]) =>
    ids.forEach((id, i) => ids.indexOf(id) !== i && problems.push(`${file}: duplicate id "${id}"`));
  unique("experience.ts", experience.map((e) => e.id));
  unique("accomplishments.ts", accomplishments.flatMap((c) => [c.id, ...c.highlights.flatMap((h) => h.id ?? [])]));
  for (const job of experience) {
    const roles = rolesOf(job);
    if (!roles.length) problems.push(`experience.ts: "${job.id}" has an empty roles list`);
    for (const r of roles) for (const d of [r.start, r.end]) {
      if (d !== undefined && !PERIOD.test(String(d))) problems.push(`experience.ts: "${job.id}" has an invalid date "${d}" (use 2027 or "2027-03")`);
    }
  }
  if (desktopLayout.grid.length && !sketch(desktopLayout, Object.values(desktopLayout.key))) {
    problems.push("accomplishments.ts: `desktopLayout` needs rows of equal length and one rectangle for every mark in its `key`");
  }
  for (const a of accomplishments) {
    if (!a.highlights.length) problems.push(`accomplishments.ts: "${a.id}" has no highlights`);
    const [lead] = a.highlights;
    if (a.stage && lead && (!lead.video || !lead.image || lead.paper || lead.link || lead.more || a.quote || a.highlights.length > 1)) {
      problems.push(`accomplishments.ts: "${a.id}" uses \`stage\`, which takes one highlight with a \`video\` and an \`image\` and no \`link\`, \`more\`, or \`quote\``);
    }
    for (const h of a.highlights) {
      if (h.paper && (h !== lead || h.image || h.video)) problems.push(`accomplishments.ts: "${h.title}" uses \`paper\`, which replaces the picture or video of a card's first highlight`);
      if (h.video && !youtubeId(h.video.url)) problems.push(`accomplishments.ts: "${h.title}" needs a YouTube link for \`video\`; use \`link\` for other sites`);
      if (h.image?.keep) {
        const [l, t, r, b] = h.image.keep;
        if (!(l >= 0 && t >= 0 && r <= 100 && b <= 100 && l < r && t < b)) problems.push(`accomplishments.ts: "${h.image.src}" needs \`keep\` as [left, top, right, bottom] in percent`);
        if (h !== lead || a.size !== "large" || a.stage || h.video || h.image.kind !== "photo") problems.push(`accomplishments.ts: "${h.image.src}" uses \`keep\`, which is for the photo at the head of a large card`);
      }
      const images: (CardImage | undefined)[] = [h.image, h.image?.inset, ...(h.more?.images ?? [])];
      for (const img of images) {
        if (img?.focus !== undefined && !POSITION.test(img.focus)) problems.push(`accomplishments.ts: "${img.src}" has an invalid focus "${img.focus}" (use something like "50% 20%")`);
        if (img?.credit && /^[\s,.;:]/.test(img.credit)) problems.push(`accomplishments.ts: "${img.src}" has a credit that starts with punctuation`);
      }
    }
  }
  for (const w of writing) if (Number.isNaN(Date.parse(w.date))) problems.push(`writing.ts: "${w.title}" has an invalid date "${w.date}"`);
  if (problems.length) throw new Error(`Content problems:\n${problems.join("\n")}`);
}
