'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { CreateBounty } from '@/components/CreateBounty';
import { SubmitData } from '@/components/SubmitData';
import { BountyList } from '@/components/BountyList';

export default function Home() {
  const { connected } = useWallet();

  return (
    <div className="container">
      <header style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ color: 'white', fontSize: '3rem', marginBottom: '1rem' }}>
          AI Data Bounty Protocol
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '1.2rem', marginBottom: '2rem' }}>
          Decentralized AI data verification with x402 payment protocol
        </p>
        <WalletMultiButton />
      </header>

      {connected ? (
        <>
          <CreateBounty />
          <SubmitData />
          <BountyList />
        </>
      ) : (
        <div className="card" style={{ textAlign: 'center' }}>
          <h2>Connect Your Wallet</h2>
          <p style={{ marginTop: '1rem', color: '#666' }}>
            Please connect your Solana wallet to interact with the bounty protocol
          </p>
        </div>
      )}
    </div>
  );
}
