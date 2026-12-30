"use client";

import { MEALS_EXPERIENCE_ID } from "../anchors";
import styles from "./MealsCallout.module.css";

const SCROLL_OFFSET_PX = -180;

function scrollToTarget() {
  const target = document.getElementById(MEALS_EXPERIENCE_ID);
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY + SCROLL_OFFSET_PX;
  window.scrollTo({ top, behavior: "smooth" });
}

export default function MealsCallout() {
  return (
    <div className="relative w-full h-callout overflow-hidden mt-12">
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={styles.watermark}>84K</span>
      </div>

      <div className="relative z-10 w-full h-full flex flex-col justify-center items-center text-foreground">
        <div className="tooltip w-3/4 md:w-1/2" data-tip="Click to learn how" onClick={scrollToTarget}>
          <h2 className="text-3xl md:text-4xl leading-callout font-normal text-center text-copy-bright py-2 px-4 rounded-lg transition-all duration-300 ease-in-out hover:bg-surface-raised hover:shadow-lg hover:scale-105 hover:opacity-90 hover:cursor-pointer">
            Leveraged technology to raise <br />
            <span className="bg-gradient-to-r from-yellow-200 via-red-300 to-pink-300 text-transparent bg-clip-text font-medium">
              84,000 meals
            </span>
            {"  "}for children in need.
          </h2>
        </div>
      </div>
    </div>
  );
}
