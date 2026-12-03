import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import StyledComponentsRegistry from '@/lib/registry';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Emil Akerman - Full-Stack & Mobile Developer',
  description: 'Portfolio of Emil Akerman, a full-stack and mobile developer building web apps with Next.js and NestJS and cross-platform mobile apps with React Native and Flutter.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The home page's look script adds attributes to <html> before hydration.
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable} style={{ fontFamily: 'var(--font-inter)' }}>
        <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
      </body>
    </html>
  );
}
