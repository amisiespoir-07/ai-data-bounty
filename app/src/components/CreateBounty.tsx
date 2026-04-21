'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { BN } from '@coral-xyz/anchor';
import { useProgram } from '@/hooks/useProgram';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Plus } from 'lucide-react';

export function CreateBounty() {
  const wallet = useWallet();
  const program = useProgram();
  const [bountyId, setBountyId] = useState('');
  const [rewardAmount, setRewardAmount] = useState('');
  const [harnessKey, setHarnessKey] = useState('');
  const [loading, setLoading] = useState(false);

  const createBounty = async () => {
    if (!wallet.publicKey || !program) return;
    
    setLoading(true);
    try {
      const [bountyPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('bounty'),
          wallet.publicKey.toBuffer(),
          Buffer.from(bountyId),
        ],
        program.programId
      );

      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('vault'), bountyPda.toBuffer()],
        program.programId
      );

      const tx = await program.methods
        .makeBounty(
          bountyId,
          new BN(parseFloat(rewardAmount) * LAMPORTS_PER_SOL),
          new PublicKey(harnessKey)
        )
        .accounts({
          bounty: bountyPda,
          creator: wallet.publicKey,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      alert(`Bounty created! TX: ${tx}`);
      setBountyId('');
      setRewardAmount('');
      setHarnessKey('');
    } catch (error) {
      console.error('Error creating bounty:', error);
      alert(`Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-card/95 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Create Bounty
        </CardTitle>
        <CardDescription>
          Post a new AI data bounty with escrowed rewards
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          placeholder="Bounty ID (e.g., 'image-classification-001')"
          value={bountyId}
          onChange={(e) => setBountyId(e.target.value)}
        />
        <Input
          type="number"
          placeholder="Reward Amount (SOL)"
          value={rewardAmount}
          onChange={(e) => setRewardAmount(e.target.value)}
        />
        <Input
          placeholder="Harness Public Key (AI Verifier)"
          value={harnessKey}
          onChange={(e) => setHarnessKey(e.target.value)}
        />
        <Button 
          onClick={createBounty} 
          disabled={loading || !bountyId || !rewardAmount || !harnessKey || !program}
          className="w-full"
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {loading ? 'Creating...' : 'Create Bounty'}
        </Button>
      </CardContent>
    </Card>
  );
}
