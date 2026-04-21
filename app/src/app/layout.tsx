import type { Metadata } from 'next';
import { WalletProvider } from '@/components/WalletProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Data Bounty Protocol',
  description: 'Decentralized AI data verification with x402 payment protocol',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
