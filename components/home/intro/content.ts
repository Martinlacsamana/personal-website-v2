export type TerminalTone = "warning" | "error" | "success" | "copy";

export type TerminalLine = {
  prefix: "$" | ">" | "?";
  tone?: TerminalTone;
  text: string;
  delay: number;
  pauseAt?: number;
  pauseDuration?: number;
  cursorLingerDuration?: number;
};

export const terminalLines: TerminalLine[] = [
  { prefix: "$", text: "npm install childhood", delay: 2000, cursorLingerDuration: 1200 },
  { prefix: ">", tone: "warning", text: "Dad: Don't be afraid of the unknown.", delay: 4200 },
  { prefix: ">", tone: "warning", text: "Mom: Be kind to the world.", delay: 5800 },
  { prefix: "?", tone: "error", text: "Brothers: Try not to f*ck up.", delay: 7000 },
  { prefix: ">", tone: "success", text: "Brothers: We love you.", delay: 8300 },
  { prefix: ">", tone: "copy", text: "... love you too.", delay: 9700, pauseAt: 3, pauseDuration: 800 },
];

export type Technology = {
  name: string;
  logo: string;
  small?: boolean;
};

export const technologies: Technology[] = [
  { name: "Firebase", logo: "/logos/firebase.svg" },
  { name: "NextJS", logo: "/logos/nextjs.svg" },
  { name: "NodeJS", logo: "/logos/nodejs.svg" },
  { name: "Django", logo: "/logos/django.svg" },
  { name: "MongoDB", logo: "/logos/mongodb.svg" },
  { name: "AWS", logo: "/logos/aws.svg", small: true },
  { name: "Python", logo: "/logos/python.svg" },
  { name: "Java", logo: "/logos/java.svg", small: true },
  { name: "Golang", logo: "/logos/golang.svg", small: true },
  { name: "Typescript", logo: "/logos/typescript.svg" },
  { name: "Docker", logo: "/logos/docker.svg" },
  { name: "Postman", logo: "/logos/postman.svg" },
  { name: "Linear", logo: "/logos/linear.svg" },
];
