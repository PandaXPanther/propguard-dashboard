import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PropGuard — Live Compliance Dashboard',
  description: 'Real-time prop firm account compliance monitor. Never blow your challenge.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#020617' }}>{children}</body>
    </html>
  );
}
