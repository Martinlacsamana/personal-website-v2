import type { WorkImage } from "./types";

export type ProjectLink = { kind: "code" | "demo" | "website"; href: string };

export type Project = {
  id: string;
  title: string;
  description: string;
  stack: string[];
  /** The first link is the primary one. */
  links: ProjectLink[];
  /** Cover shown in the list. A drawn orbit stands in when there is none. */
  image?: WorkImage;
  /** Screenshots and other pictures shown when the project is opened. */
  gallery?: WorkImage[];
};

export const projects: Project[] = [
  {
    id: "jarvis",
    title: "Personal AI Assistant ‘Jarvis’",
    description:
      "Built a phone-based assistant leveraging Twilio Webhooks and OpenAI’s real-time WebSocket API for natural speech-to-speech interaction. Features a Node.js/Express backend with TwiML call routing and Postgres-backed memory, with an upcoming Next.js/React dashboard for conversation visualization.",
    stack: ["Node.js/Express", "Twilio/OpenAI", "PostgreSQL", "Render", "React", "Next.js", "TypeScript"],
    links: [
      { kind: "code", href: "https://github.com/Martinlacsamana/my-assistant" },
    ],
    image: { src: "/images/jarvis.webp", alt: "Glowing sound wave in blue and amber light", width: 1152, height: 864, kind: "artwork" },
  },
  {
    id: "interview-prep",
    title: "Interview Prep AI-Agent",
    description:
      "Built with Flask + Uvicorn, this Telegram bot generates coding challenges and provides personalized feedback. Integrates OpenAI API, uses MongoDB for user data tracking, and features automated email alerts via SendGrid.",
    stack: ["Flask", "OpenAI", "MongoDB", "Docker", "GCP"],
    links: [
      { kind: "code", href: "https://github.com/Martinlacsamana/interview-prep-assistant" },
    ],
    image: { src: "/images/interview-exchange.webp", alt: "Two bursts of light reaching toward each other", width: 1152, height: 864, kind: "artwork" },
  },
  {
    id: "patent-analyzer",
    title: "Patent Analyzer (P.AI)",
    description:
      "Built an AI-driven patent analysis platform for medical professionals and researchers. Streamlines patent discovery by enabling quick access to insights and interactive document analysis, reducing technical barriers in patent research.",
    stack: ["React", "Next.js", "Redux", "Tailwind CSS"],
    links: [
      { kind: "demo", href: "https://www.youtube.com/watch?v=6zexBGYYj_w" },
      { kind: "code", href: "https://github.com/Martinlacsamana/patent-analyzer" },
    ],
    image: { src: "/images/patent-lattice.webp", alt: "Strands of light woven into a lattice", width: 1152, height: 864, kind: "artwork" },
    gallery: [{ src: "/images/patent-analyzer.webp", alt: "Patent Analyzer upload screen", width: 1050, height: 660, kind: "screenshot" }],
  },
  {
    id: "github-analyzer",
    title: "GitHub Commit Analyzer",
    description:
      "Processes and classifies over 1,500 commits across multiple repositories to provide insights into coding patterns and development workflows through systematic commit analysis (latter is under development).",
    stack: ["Python", "Flask", "MongoDB", "GitHub API"],
    links: [
      { kind: "code", href: "https://github.com/Martinlacsamana/learning-log" },
    ],
    image: { src: "/images/commit-branches.webp", alt: "Strands of light branching apart and merging again", width: 1152, height: 864, kind: "artwork" },
  },
  {
    id: "learnify",
    title: "Learnify",
    description:
      "A proof-of-concept testing page showcasing modern web development practices and UI/UX principles. Demonstrates responsive design and engaging user interfaces for an educational platform.",
    stack: ["Next.js", "React", "Vercel"],
    links: [
      { kind: "website", href: "https://learnify-xoon.vercel.app/" },
      { kind: "code", href: "https://github.com/Martinlacsamana/learnify/tree/main/learnify" },
    ],
    image: { src: "/images/learning-steps.webp", alt: "A staircase of light rising from blue into amber", width: 1152, height: 864, kind: "artwork" },
    gallery: [{ src: "/images/learnify.webp", alt: "Learnify landing page", width: 1600, height: 866, kind: "screenshot" }],
  },
];
