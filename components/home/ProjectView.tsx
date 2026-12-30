"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { sceneStore } from "@/components/scene/store";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Stack } from "@/components/ui/Stack";
import type { Project } from "@/content/projects";
import { ProjectLinks } from "./ProjectLinks";

export const ordinal = (i: number) => String(i + 1).padStart(2, "0");

type Props = { projects: Project[]; index: number | null; onChange: (index: number | null) => void };

/** One project at a time, with its pictures at full size. */
export function ProjectView({ projects, index, onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = index !== null;
  const count = projects.length;

  useEffect(() => {
    const el = dialog.current!;
    if (!open) {
      if (el.open) el.close();
      return;
    }
    if (!el.open) el.showModal();
    sceneStore.set({ hidden: true });
    return () => sceneStore.set({ hidden: false });
  }, [open]);

  useEffect(() => { dialog.current?.querySelector(".view-body")?.scrollTo({ top: 0, behavior: "instant" }); }, [index]);

  const step = (d: number) => index !== null && onChange((index + d + count) % count);
  const project = index === null ? null : projects[index];
  const pictures = project ? (project.gallery?.length ? project.gallery : project.image ? [project.image] : []) : [];

  return (
    <dialog ref={dialog} className="sheet view" aria-labelledby="view-title" onClose={() => onChange(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
      }}>
      {project && index !== null && (
        <div className="flex h-full flex-col">
          <div className="shell flex h-(--header) shrink-0 items-center justify-between border-b border-line">
            <p className="label tabular-nums" aria-live="polite"><span className="text-ink">{ordinal(index)}</span> / {ordinal(count - 1)}</p>
            <div className="flex items-center gap-2">
              {count > 1 && <>
                <button type="button" className="control" aria-label="Previous project" onClick={() => step(-1)}><Icon name="right" className="rotate-180" /></button>
                <button type="button" className="control" aria-label="Next project" onClick={() => step(1)}><Icon name="right" /></button>
              </>}
              <button type="button" className="control ml-4" onClick={() => dialog.current?.close()}>Close <Icon name="close" /></button>
            </div>
          </div>
          <div className="view-body min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div key={project.id} className="view-grid shell">
              <div className="view-copy">
                <h2 id="view-title" className="heading">{project.title}</h2>
                <p className="mt-6 max-w-[52ch] text-ink-2">{project.description}</p>
                <div className="mt-6"><Stack items={project.stack} /></div>
                <div className="mt-6"><ProjectLinks project={project} /></div>
              </div>
              <div className="space-y-6">
                {pictures.length ? pictures.map((p) => (
                  <div key={p.src} className="view-picture">
                    <Image src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="(min-width: 1024px) 60vw, 100vw" quality={85} className="h-auto w-full rounded-sm" />
                  </div>
                )) : <Media sizes="60vw" className="aspect-[3/2]" />}
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
