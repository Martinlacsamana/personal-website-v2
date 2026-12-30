import type { Locator, Page } from '@playwright/test';

export const role = 'Field Engineer @ Cursor';

export const terminalLines = [
  'npm install childhood',
  "Dad: Don't be afraid of the unknown.",
  'Mom: Be kind to the world.',
  'Brothers: Try not to f*ck up.',
  'Brothers: We love you.',
  '... love you too.',
];

export const technologies = [
  'Firebase', 'NextJS', 'NodeJS', 'Django', 'MongoDB', 'AWS', 'Python',
  'Java', 'Golang', 'Typescript', 'Docker', 'Postman', 'Linear',
];

/** Oldest first. */
export const experiences = [
  {
    company: 'Superlative Secret Society',
    title: 'Partnership & Development Lead',
    years: '2021 - 2022',
    summary: 'At the forefront of the NFT boom',
    url: 'https://opensea.io/collection/superlativesecretsociety',
  },
  {
    company: 'Elavize',
    title: 'Founding Engineer',
    years: '2023 - 2024',
    summary: 'Led end-to-end development of a platform',
  },
  {
    company: 'Metaverse HQ',
    title: 'Backend Engineer',
    years: '2024 - 2025',
    summary: 'At the #1 Rewards Platform in the Metaverse',
    url: 'https://app.mvhq.io/',
  },
  {
    company: 'Ataraxis AI',
    title: 'Founding Platform Engineer',
    years: '2025 - 2026',
    summary: 'Leading platform and integrations',
    url: 'https://www.ataraxis.ai/',
  },
  {
    company: 'Cursor',
    title: 'Field Engineer',
    years: '2026 - Present',
    summary: 'Enabling engineering teams to build fast and reliably',
    url: 'https://cursor.com',
  },
];

export const projects = [
  {
    title: "Personal AI Assistant 'Jarvis'",
    summary: 'Built a phone-based assistant',
    tech: ['NodeJS/Express', 'Twilio/OpenAI', 'PostgreSQL', 'Render', 'React/NextJS/Typescript'],
    links: { Github: 'https://github.com/Martinlacsamana/my-assistant' },
  },
  {
    title: 'Interview Prep AI-Agent',
    summary: 'this Telegram bot generates coding challenges',
    tech: ['Flask', 'OpenAI', 'MongoDB', 'Docker', 'GCP'],
    links: { Github: 'https://github.com/Martinlacsamana/interview-prep-assistant' },
  },
  {
    title: 'Patent Analyzer (P.AI)',
    summary: 'Built an AI-driven patent analysis platform',
    tech: ['React', 'NextJS', 'Redux', 'TailwindCSS'],
    links: {
      Demo: 'https://www.youtube.com/watch?v=6zexBGYYj_w',
      Github: 'https://github.com/Martinlacsamana/patent-analyzer',
    },
  },
  {
    title: 'GitHub Commit Analyzer',
    summary: 'Processes and classifies over 1,500 commits',
    tech: ['Python', 'Flask', 'MongoDB', 'GitHub API'],
    links: { Github: 'https://github.com/Martinlacsamana/learning-log' },
  },
  {
    title: 'Learnify',
    summary: 'A proof-of-concept testing page',
    tech: ['Next.js', 'React', 'Vercel'],
    links: {
      Website: 'https://learnify-xoon.vercel.app/',
      Github: 'https://github.com/Martinlacsamana/learnify/tree/main/learnify',
    },
  },
] satisfies { title: string; summary: string; tech: string[]; links: Record<string, string> }[];

export const viewportWidth = (page: Page) => page.viewportSize()!.width;

/** The site may render one copy per breakpoint, so pick the one on screen. */
export const visibleText = (page: Page, text: string | RegExp) =>
  page.getByText(text).filter({ visible: true });

export const experienceHeading = (page: Page, company: string, years: string) =>
  page.getByRole('heading', { name: `${company} · ${years}` });

export const mealsCallout = (page: Page) =>
  page.getByRole('heading', { name: /84,000 meals/ });

export const experienceLink = (page: Page, url: string) =>
  page.getByRole('link', { name: 'Visit Website' }).and(page.locator(`[href="${url}"]`));

export const projectLink = (page: Page, label: string, url: string) =>
  page.getByRole('link', { name: label, exact: true }).and(page.locator(`[href="${url}"]`));

/** The smallest visible block that contains all of the given content. */
export function block(page: Page, ...content: Locator[]) {
  let found = page.locator('body *');
  for (const item of content) found = found.filter({ has: item });
  return found.filter({ visible: true }).last();
}

/** Scrolls instantly so the target sits in the middle of the viewport. */
export const centerOn = (target: Locator) =>
  target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

/** Opacity as the user sees it, including faded ancestors. */
export const shownOpacity = (target: Locator) =>
  target.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
