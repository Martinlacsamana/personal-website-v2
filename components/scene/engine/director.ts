import type { ShotName } from "../phases";
import { flight } from "./flight";
import { lost } from "./lost";
import { night } from "./night";
import type { Frame } from "./renderer";
import type { Input, Stage } from "./shot";

export function direct(name: ShotName, input: Input, stage: Stage): Frame {
  return { ...directShot(name, input, stage), low: input.tier === 0 };
}

function directShot(name: ShotName, input: Input, stage: Stage): Frame {
  switch (name) {
    case "flight": return flight(input, stage);
    case "night": return night(input, stage);
    case "lost": return lost(input, stage);
    default: {
      const unknown: never = name;
      throw new Error(`Unknown shot ${unknown}`);
    }
  }
}
