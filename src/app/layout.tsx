import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { SmartHouseProvider } from '@/context/SmartHouseContext';
import { ControlRoomShell } from '@/components/layout/ControlRoomShell';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Smart House 1 — Web Control Room',
  description:
    'Pusat pemantauan dan pengendalian rumah pintar Smart House 1 terhubung langsung dengan Supabase Realtime.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmartHouseProvider>
          <ControlRoomShell>{children}</ControlRoomShell>
        </SmartHouseProvider>
      </body>
    </html>
  );
}
