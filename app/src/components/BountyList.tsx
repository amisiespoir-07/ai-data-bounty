'use client';

import { useState, useEffect } from 'react';
import { useProgram } from '@/hooks/useProgram';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

export function BountyList() {
  const program = useProgram();
  const [bounties, setBounties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBounties = async () => {
      if (!program) {
        setLoading(false);
        return;
      }

      try {
        // Fetch all bounty accounts using Anchor's account API
        const accounts = await program.account.bounty.all();
        setBounties(accounts);
      } catch (error) {
        console.error('Error fetching bounties:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBounties();
  }, [program]);

  return (
    <div className="card">
      <h2>Active Bounties</h2>
      {loading ? (
        <p style={{ color: '#666' }}>Loading bounties...</p>
      ) : bounties.length === 0 ? (
        <p style={{ color: '#666' }}>No bounties found. Create one to get started!</p>
      ) : (
        <div>
          {bounties.map((bounty, idx) => (
            <div key={idx} style={{ 
              padding: '1rem', 
              border: '1px solid #e0e0e0', 
              borderRadius: '8px', 
              marginBottom: '1rem' 
            }}>
              <p><strong>Address:</strong> {bounty.publicKey.toString()}</p>
              <p><strong>Creator:</strong> {bounty.account.creator.toString().slice(0, 8)}...</p>
              <p><strong>Reward:</strong> {bounty.account.rewardAmount.toNumber() / LAMPORTS_PER_SOL} SOL</p>
              <p><strong>Status:</strong> {bounty.account.isVerified ? '✅ Verified' : '⏳ Pending'}</p>
              {bounty.account.taker.toString() !== '11111111111111111111111111111111' && (
                <p><strong>Taker:</strong> {bounty.account.taker.toString().slice(0, 8)}...</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
