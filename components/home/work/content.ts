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
    id: "SuperlativeSS",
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
