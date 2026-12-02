import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CineForge AI — 3D Movie & VFX Studio',
  description: 'From Story to Screen with AI. Fully editable browser-native 3D & VFX studio.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-blue-500/30">{children}</body>
    </html>
  );
}
