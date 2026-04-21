'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '@/hooks/useProgram';
import bs58 from 'bs58';

export function SubmitData() {
  const wallet = useWallet();
  const program = useProgram();
  const [bountyAddress, setBountyAddress] = useState('');
  const [ipfsCid, setIpfsCid] = useState('');
  const [loading, setLoading] = useState(false);

  const submitData = async () => {
    if (!wallet.publicKey || !program) return;
    
    setLoading(true);
    try {
      // Convert IPFS CID to 32-byte hash
      const cidBytes = bs58.decode(ipfsCid);
      const dataHash = new Uint8Array(32);
      dataHash.set(cidBytes.slice(0, 32));

      // Call the program using Anchor's methods API
      const tx = await program.methods
        .submitData(Array.from(dataHash))
        .accounts({
          bounty: new PublicKey(bountyAddress),
          taker: wallet.publicKey,
        })
        .rpc();

      alert(`Data submitted! TX: ${tx}`);
      setBountyAddress('');
      setIpfsCid('');
    } catch (error) {
      console.error('Error submitting data:', error);
      alert(`Failed to submit data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Submit Data</h2>
      <input
        type="text"
        placeholder="Bounty Address"
        value={bountyAddress}
        onChange={(e) => setBountyAddress(e.target.value)}
      />
      <input
        type="text"
        placeholder="IPFS CID (e.g., QmXxx...)"
        value={ipfsCid}
        onChange={(e) => setIpfsCid(e.target.value)}
      />
      <button onClick={submitData} disabled={loading || !bountyAddress || !ipfsCid || !program}>
        {loading ? 'Submitting...' : 'Submit Data'}
      </button>
    </div>
  );
}
