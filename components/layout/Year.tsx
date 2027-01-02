"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Keeps the copyright year current between deploys. */
export function Year({ built }: { built: number }) {
  return useSyncExternalStore(noop, () => new Date().getFullYear(), () => built);
}
