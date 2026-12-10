import "./dashboard-theme.css";

import { Plus_Jakarta_Sans, Work_Sans } from "next/font/google";

const headingFont = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const bodyFont = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
});

export const dashboardThemeClass = `dashboard-theme ${headingFont.variable} ${bodyFont.variable}`;
