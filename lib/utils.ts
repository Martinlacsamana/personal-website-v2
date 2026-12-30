import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"
import { fontSize, spacing, transitionProperty } from "@/styles/tokens"

const twMerge = extendTailwindMerge({
  extend: {
    theme: { spacing: Object.keys(spacing) },
    classGroups: {
      "font-size": [{ text: Object.keys(fontSize) }],
      transition: [{ transition: Object.keys(transitionProperty) }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
