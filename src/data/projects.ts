export type Platform = "ios" | "android" | "both";

interface BaseProject {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  screenshotUrl?: string;
  /** Your role on the project, shown on its card when set. */
  role?: string;
}

export interface MobileProject extends BaseProject {
  kind: "mobile";
  platform: Platform;
  framework: string;
}

export interface WebProject extends BaseProject {
  kind: "web";
  stack: string[];
  url?: string;
  /**
   * Asks search engines not to quote this card's text in results. Put its
   * screenshot in public/screenshots/noindex/ to keep that out of image
   * search as well.
   */
  hideFromSearch?: boolean;
  /** Hovering the browser frame explodes it into the layers of its stack. */
  explodeLayers?: boolean;
}

export type Project = MobileProject | WebProject;

export const webProjects: WebProject[] = [
  {
    kind: "web",
    id: "growth-embedded",
    name: "Growth Embedded",
    description:
      "Helps companies find their next customer through the relationships they already have. Next.js frontend and NestJS API on Google Cloud, with all infrastructure defined in Terraform.",
    accentColor: "#d2ebbe",
    role: "Lead Developer",
    screenshotUrl: "/screenshots/growthembedded.png",
    stack: ["Next.js", "NestJS", "GCP", "Terraform"],
    explodeLayers: true,
  },
  {
    kind: "web",
    id: "claire-web",
    name: "Claire Web",
    description:
      "Web admin for the Claire treatment programme, where staff follow each patient's current step and progress. Part of a full-stack project covering the Flutter mobile app, this web app and a Serverpod backend on Google Cloud.",
    accentColor: "#e8a6b4",
    role: "Full-Stack Developer",
    stack: ["Flutter Web", "Serverpod", "Contentful", "GCP"],
    explodeLayers: true,
    screenshotUrl: "/screenshots/claire-web.png",
  },
  {
    kind: "web",
    id: "ballers-web",
    name: "Ballers",
    description:
      "Admin portal for managing Ballers App, a football mobile app.",
    accentColor: "#f0654a",
    role: "Front-End Developer",
    stack: ["Flutter Web"],
    screenshotUrl: "/screenshots/ballers-web.webp",
  },
  {
    kind: "web",
    id: "seniora-manager",
    name: "Seniora Manager",
    description:
      "Web app where home-care providers manage cases, customers, staff, schedules and orders. The web part of the full-stack Seniora project, backed by a NestJS API on Google Cloud.",
    accentColor: "#e59ac0",
    role: "Full-Stack Developer",
    stack: ["Next.js", "NestJS", "GCP"],
    explodeLayers: true,
    screenshotUrl: "/screenshots/seniora-manager.webp",
  },
  {
    kind: "web",
    id: "webbshop-hemvard",
    name: "Webbshop för hemvård",
    description:
      "Online shop where a home-care provider presents its services and customers browse and order them.",
    accentColor: "#9fd18b",
    stack: ["Next.js", "NestJS", "GCP"],
    screenshotUrl: "/screenshots/noindex/webbshop-hemvard.webp",
    hideFromSearch: true,
  },
];

export const mobileProjects: MobileProject[] = [
  {
    kind: "mobile",
    id: "homevolt",
    name: "Homevolt",
    description:
      "Smart home energy management app for monitoring and optimizing household electricity consumption.",
    accentColor: "#22c55e",
    platform: "both",
    framework: "Flutter",
    screenshotUrl: "/screenshots/homevolt1.webp",
  },
  {
    kind: "mobile",
    id: "citizen-sea",
    name: "Citizen Sea",
    description:
      "Marine conservation platform connecting citizen scientists with ocean monitoring initiatives.",
    accentColor: "#06b6d4",
    platform: "both",
    framework: "Flutter",
    screenshotUrl: "/screenshots/citizensea.png",
  },
  {
    kind: "mobile",
    id: "claire",
    name: "Claire",
    description:
      "AI-powered personal assistant app designed for seamless daily task management.",
    accentColor: "#a78bfa",
    platform: "ios",
    framework: "Flutter",
    role: "Full-Stack Developer",
    screenshotUrl: "/screenshots/claire.png",
  },
  {
    kind: "mobile",
    id: "seniora",
    name: "Seniora",
    description:
      "Elder care companion app providing health reminders, emergency contacts, and wellness tracking.",
    accentColor: "#f472b6",
    platform: "both",
    framework: "React Native",
    role: "Full-Stack Developer",
    screenshotUrl: "/screenshots/seniora.webp",
  },
  {
    kind: "mobile",
    id: "undisclosed-app",
    name: "Undisclosed App",
    description:
      "Smoking cessation app with progress tracking, health milestones, and motivational support.",
    accentColor: "#fb923c",
    platform: "both",
    framework: "React Native",
  },
  {
    kind: "mobile",
    id: "kwick-expense",
    name: "Kwick Expense",
    description:
      "B2B receipt management app where employees capture and submit receipts on the go and companies keep track of their expenses.",
    accentColor: "#6366f1",
    platform: "both",
    framework: "Flutter",
    role: "Lead Front-End Developer",
    screenshotUrl: "/screenshots/kwick.png",
  },
];
