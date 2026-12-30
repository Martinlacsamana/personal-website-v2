import { MEALS_EXPERIENCE_ID } from "../anchors";

export interface Experience {
  id?: string;
  title: string;
  company: string;
  years: string;
  paragraphs: string[];
  image: string;
  /** Which side the image sits on in the wide layout. */
  imageSide: "left" | "right";
  link?: string;
  hoverLabel: string;
}

/** Oldest first. */
export const experiences: Experience[] = [
  {
    id: MEALS_EXPERIENCE_ID,
    title: "Partnership & Development Lead",
    company: "Superlative Secret Society",
    years: "2021 - 2022",
    paragraphs: [
      "At the forefront of the NFT boom, I led a community of over 5,000 NFT holders, deeply immersed in blockchain technology and Web3 innovations. By streamlining communication between cross-functional teams, we achieved over $9 million in secondary sales. Through an auction involving our art and passionate collectors, we raised over $70,000 (including smaller initiatives) to provide 84,000+ meals to those in need globally.",
      "This client-facing role introduced me to the transformative power of technology and inspired my journey into using it to hopefully create a positive impact in everyday life.",
    ],
    image: "/SuperlativeSecretSociety.png",
    imageSide: "right",
    link: "https://opensea.io/collection/superlativesecretsociety",
    hoverLabel: "Visit Website",
  },
  {
    title: "Founding Engineer",
    company: "Elavize",
    years: "2023 - 2024",
    paragraphs: [
      "Led end-to-end development of a platform that streamlined the job application process, helping candidates navigate from initial application to final offer. The platform included secure authentication, AI-tooling integrations, and a dynamic kanban board for tracking applications. Tech stack: NextJS, Node/Express, MongoDB, AWS, and Google Cloud.",
    ],
    image: "/ELAVIZE.png",
    imageSide: "left",
    hoverLabel: "Under Construction",
  },
  {
    title: "Backend Engineer",
    company: "Metaverse HQ",
    years: "2024 - 2025",
    paragraphs: [
      "At the #1 Rewards Platform in the Metaverse, I helped shape the future of Web3 engagement by building systems that made the platform more secure and enjoyable for our community of 700K+ users. From enhancing security to optimizing performance, every line of code was written with our users' experience in mind. Tech stack: Django, PostgreSQL, Docker, and Google Cloud.",
    ],
    image: "/MVHQ.png",
    imageSide: "right",
    link: "https://app.mvhq.io/",
    hoverLabel: "Visit Website",
  },
  {
    id: "Ataraxis",
    title: "Founding Platform Engineer",
    company: "Ataraxis AI",
    years: "2025 - 2026",
    paragraphs: [
      "Leading platform and integrations to bring our AI models into the hands of clinicians, working to enhance cancer care for millions of patients. Hoping to build a better tomorrow with precision oncology at scale.",
    ],
    image: "/AtaraxisBackground.JPG",
    imageSide: "left",
    link: "https://www.ataraxis.ai/",
    hoverLabel: "Visit Website",
  },
  {
    id: "Cursor",
    title: "Field Engineer",
    company: "Cursor",
    years: "2026 - Present",
    paragraphs: [
      "Enabling engineering teams to build fast and reliably with Cursor.",
    ],
    image: "/Cursor.png",
    imageSide: "right",
    link: "https://cursor.com",
    hoverLabel: "Visit Website",
  },
];

export type ProjectLinkType = "github" | "demo" | "website";

export interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  image: string;
  links: { type: ProjectLinkType; url: string }[];
}

export const projects: Project[] = [
  {
    id: "jarvis",
    title: "Personal AI Assistant 'Jarvis'",
    description:
      "Built a phone-based assistant leveraging Twilio Webhooks and OpenAI's real-time WebSocket API for natural speech-to-speech interaction. Features a Node.js/Express backend with TwiML call routing and Postgres-backed memory, with an upcoming Next.js/React dashboard for conversation visualization.",
    technologies: ["NodeJS/Express", "Twilio/OpenAI", "PostgreSQL", "Render", "React/NextJS/Typescript"],
    image: "https://imageio.forbes.com/specials-images/imageserve/67bc72774820272afbc92a90//960x0.jpg?height=419&width=711&fit=bounds",
    links: [
      { type: "github", url: "https://github.com/Martinlacsamana/my-assistant" },
    ],
  },
  {
    id: "interview-prep",
    title: "Interview Prep AI-Agent",
    description:
      "Built with Flask + Uvicorn, this Telegram bot generates coding challenges and provides personalized feedback. Integrates OpenAI API, uses MongoDB for user data tracking, and features automated email alerts via SendGrid.",
    technologies: ["Flask", "OpenAI", "MongoDB", "Docker", "GCP"],
    image: "https://tii.imgix.net/production/articles/12694/e31f7eae-c356-478d-b311-98f1536297a8.jpg?auto=compress&fit=crop&auto=format",
    links: [
      { type: "github", url: "https://github.com/Martinlacsamana/interview-prep-assistant" },
    ],
  },
  {
    id: "patent-analyzer",
    title: "Patent Analyzer (P.AI)",
    description:
      "Built an AI-driven patent analysis platform for medical professionals and researchers. Streamlines patent discovery by enabling quick access to insights and interactive document analysis, reducing technical barriers in patent research.",
    technologies: ["React", "NextJS", "Redux", "TailwindCSS"],
    image: "https://personal-website-random-assets.s3.us-west-1.amazonaws.com/PAI.png",
    links: [
      { type: "demo", url: "https://www.youtube.com/watch?v=6zexBGYYj_w" },
      { type: "github", url: "https://github.com/Martinlacsamana/patent-analyzer" },
    ],
  },
  {
    id: "github-analyzer",
    title: "GitHub Commit Analyzer",
    description:
      "Processes and classifies over 1,500 commits across multiple repositories to provide insights into coding patterns and development workflows through systematic commit analysis (latter is under development).",
    technologies: ["Python", "Flask", "MongoDB", "GitHub API"],
    image: "https://www.dasca.org/Content/images/main/batch-data-pipeline.jpg",
    links: [
      { type: "github", url: "https://github.com/Martinlacsamana/learning-log" },
    ],
  },
  {
    id: "learnify",
    title: "Learnify",
    description:
      "A proof-of-concept testing page showcasing modern web development practices and UI/UX principles. Demonstrates responsive design and engaging user interfaces for an educational platform.",
    technologies: ["Next.js", "React", "Vercel"],
    image: "https://personal-website-random-assets.s3.us-west-1.amazonaws.com/Learnify.png",
    links: [
      { type: "website", url: "https://learnify-xoon.vercel.app/" },
      { type: "github", url: "https://github.com/Martinlacsamana/learnify/tree/main/learnify" },
    ],
  },
];
