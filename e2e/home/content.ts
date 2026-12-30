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

type Experience = { company: string; title: string; years: string; summary: string; url?: string };
type Project = { title: string; summary: string; tech: string[]; links: Record<string, string> };

/** Oldest first. */
export const experiences: Experience[] = [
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

export const projects: Project[] = [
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
];

export const viewportWidth = (page: Page) => page.viewportSize()!.width;

export async function box(target: Locator) {
  const found = await target.boundingBox();
  if (!found) throw new Error(`${target} has no layout box`);
  return found;
}

/** The site may render one copy per breakpoint, so pick the one on screen. */
export const visibleText = (page: Page, text: string) =>
  page.getByText(text).filter({ visible: true });

export const experienceHeading = (page: Page, { company, years }: Experience) =>
  page.getByRole('heading', { name: `${company} · ${years}` });

export const mealsCallout = (page: Page) =>
  page.getByRole('heading', { name: /84,000 meals/ });

export const carouselLabel = (page: Page) => page.getByText('Technologies Used');

export const logo = (page: Page, tech: string) => page.getByAltText(`${tech} logo`).first();

export const linkTo = (page: Page, name: string, url: string) =>
  page.getByRole('link', { name, exact: true }).and(page.locator(`[href="${url}"]`));

/** The smallest visible block that contains all of the given content. */
export function block(page: Page, ...content: Locator[]) {
  let found = page.locator('body *');
  for (const item of content) found = found.filter({ has: item });
  return found.filter({ visible: true }).last();
}

export const heroBlock = (page: Page) =>
  block(page, page.getByText('Introducing', { exact: true }), page.getByText('(AI-generated)'));

/** The terminal has no text before typing starts, so it is found by its code lines. */
export const terminalBlock = (page: Page) =>
  block(page, page.locator('code').first(), page.locator('code').last());

/** The logos overflow their own container, so the frame also takes in the callout below. */
export const carouselBlock = (page: Page) => block(page, carouselLabel(page), mealsCallout(page));

export const calloutBlock = (page: Page) =>
  block(page, mealsCallout(page), page.getByText('84K', { exact: true }));

export const experienceCard = (page: Page, experience: Experience) =>
  block(page, experienceHeading(page, experience), page.getByRole('img'));

export const projectCard = (page: Page, { title }: Project) =>
  block(page, page.getByText(title, { exact: true }), page.getByRole('link'));

/** Scrolls instantly so the target sits in the middle of the viewport. */
export const centerOn = (target: Locator) =>
  target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

/** Moves the pointer over the target even when an overlay covers it. */
export async function pointAt(page: Page, target: Locator) {
  const { x, y, width, height } = await box(target);
  await page.mouse.move(x + width / 2, y + height / 2);
}

export async function pointAtCarousel(page: Page) {
  const { y, height } = await box(logo(page, technologies[0]));
  await page.mouse.move(viewportWidth(page) / 2, y + height / 2);
}

/** Opacity as the user sees it, including faded ancestors. */
export const shownOpacity = (target: Locator) =>
  target.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
