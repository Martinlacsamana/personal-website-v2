import { terminalLines, type TerminalTone } from "./content";
import Typewriter from "./Typewriter";

const TYPING_SPEED = 40;

const toneClasses: Record<TerminalTone, string> = {
  warning: "text-warning",
  error: "text-error",
  success: "text-success",
  copy: "text-copy",
};

export default function Terminal() {
  return (
    <div className="w-full flex justify-center brightness-90 px-4 sm:px-0">
      <div className="mockup-code w-full sm:w-2/3 text-xs md:text-base" id="dominoes">
        {terminalLines.map(({ prefix, tone, ...typing }) => (
          <pre key={typing.text} data-prefix={prefix} className={tone && toneClasses[tone]}>
            <code>
              <Typewriter typingSpeed={TYPING_SPEED} {...typing} />
            </code>
          </pre>
        ))}
      </div>
    </div>
  );
}
