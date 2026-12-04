import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'READY LAUNCHPAD', description: 'Launch and explore tokens on GIWA Sepolia.' };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
