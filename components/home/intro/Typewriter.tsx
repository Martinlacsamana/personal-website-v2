"use client";

import { useEffect, useState } from "react";

type TypewriterProps = {
  text: string;
  /** Milliseconds between characters. */
  typingSpeed?: number;
  /** Milliseconds before typing starts. */
  delay?: number;
  /** Number of typed characters after which to pause. */
  pauseAt?: number;
  pauseDuration?: number;
  /** Milliseconds the cursor keeps blinking after the last character. */
  cursorLingerDuration?: number;
};

export default function Typewriter({
  text,
  typingSpeed = 50,
  delay = 0,
  pauseAt,
  pauseDuration = 1000,
  cursorLingerDuration = 0,
}: TypewriterProps) {
  const [typedCount, setTypedCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(delay === 0);
  const [isCursorHidden, setIsCursorHidden] = useState(false);

  // A separate effect so typing is scheduled after the started state renders.
  useEffect(() => {
    if (delay <= 0) return;
    const timeoutId = setTimeout(() => setHasStarted(true), delay);
    return () => clearTimeout(timeoutId);
  }, [delay]);

  useEffect(() => {
    if (!hasStarted) return;

    let count = 0;
    let timeoutId: ReturnType<typeof setTimeout>;
    const typeNextChar = () => {
      if (count < text.length) {
        count++;
        setTypedCount(count);
        timeoutId = setTimeout(typeNextChar, count === pauseAt ? pauseDuration : typingSpeed);
      } else if (cursorLingerDuration > 0) {
        timeoutId = setTimeout(() => setIsCursorHidden(true), cursorLingerDuration);
      } else {
        setIsCursorHidden(true);
      }
    };

    timeoutId = setTimeout(typeNextChar, typingSpeed);
    return () => {
      clearTimeout(timeoutId);
      setTypedCount(0);
    };
  }, [text, typingSpeed, hasStarted, pauseAt, pauseDuration, cursorLingerDuration]);

  const showCursor = hasStarted && !isCursorHidden;

  return (
    <span>
      {text.slice(0, typedCount)}
      <span className={showCursor ? "animate-blink" : "hidden"}>|</span>
    </span>
  );
}
