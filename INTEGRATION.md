# Next.js + Anchor Integration Guide

This document explains how the AI Data Bounty Protocol integrates Next.js with Anchor for seamless blockchain interaction.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js App                          │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────────────────────────────────┐        │
│  │         WalletProvider (Context)           │        │
│  │  - ConnectionProvider                      │        │
│  │  - WalletProvider                          │        │
│  │  - WalletModalProvider                     │        │
│  └────────────────┬───────────────────────────┘        │
│                   │                                     │
│                   ▼                                     │
│  ┌────────────────────────────────────────────┐        │
│  │      useAnchorProvider() Hook              │        │
│  │  Creates AnchorProvider from wallet        │        │
│  └────────────────┬───────────────────────────┘        │
│                   │                                     │
│                   ▼                                     │
│  ┌────────────────────────────────────────────┐        │
│  │         useProgram() Hook                  │        │
│  │  Returns Program instance with IDL         │        │
│  └────────────────┬───────────────────────────┘        │
│                   │                                     │
│                   ▼                                     │
│  ┌────────────────────────────────────────────┐        │
│  │          React Components                  │        │
│  │  - CreateBounty                            │        │
│  │  - SubmitData                              │        │
│  │  - BountyList                              │        │
│  └────────────────┬───────────────────────────┘        │
│                   │                                     │
│                   ▼                                     │
│  ┌────────────────────────────────────────────┐        │
│  │      Anchor Program Methods                │        │
│  │  program.methods.makeBounty().rpc()        │        │
│  └────────────────┬───────────────────────────┘        │
│                   │                                     │
└───────────────────┼─────────────────────────────────────┘
                    │
                    ▼
         ┌──────────────────────┐
         │  Solana Blockchain   │
         │  (Smart Contract)    │
         └──────────────────────┘
```

## Step-by-Step Integration

### 1. Install Required Packages

```bash
npm install @coral-xyz/anchor @solana/web3.js @solana/wallet-adapter-base @solana/wallet-adapter-react @solana/wallet-adapter-react-ui @solana/wallet-adapter-wallets
```

**Package Breakdown:**
- `@coral-xyz/anchor` - Anchor framework for TypeScript
- `@solana/web3.js` - Solana JavaScript SDK
- `@solana/wallet-adapter-*` - Wallet integration libraries

### 2. Setup Wallet Provider

Create `src/components/WalletProvider.tsx`:

```typescript
'use client';

import { useMemo } from 'react';
import { ConnectionProvider, WalletProvider as SolanaWalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';

require('@solana/wallet-adapter-react-ui/styles.css');

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const endpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'http://localhost:8899';

  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <SolanaWalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );
}
```

**Key Points:**
- `ConnectionProvider` manages RPC connection
- `WalletProvider` manages wallet state
- `WalletModalProvider` provides wallet selection UI
- `useMemo` prevents unnecessary re-renders

### 3. Wrap App with Provider

In `src/app/layout.tsx`:

```typescript
import { WalletProvider } from '@/components/WalletProvider';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
```

### 4. Create Anchor Provider Hook

Create `src/hooks/useAnchorProvider.ts`:

```typescript
'use client';

import { useMemo } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { AnchorProvider } from '@coral-xyz/anchor';

export function useAnchorProvider() {
  const { connection } = useConnection();
  const wallet = useWallet();

  const provider = useMemo(() => {
    if (!wallet.publicKey) {
      return null;
    }

    return new AnchorProvider(
      connection,
      wallet as any,
      AnchorProvider.defaultOptions()
    );
  }, [connection, wallet]);

  return provider;
}
```

**Why This Hook?**
- Bridges wallet-adapter and Anchor
- Creates provider only when wallet is connected
- Memoizes to prevent unnecessary recreations

### 5. Create Program Hook

Create `src/hooks/useProgram.ts`:

```typescript
'use client';

import { useMemo } from 'react';
import { Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import { useAnchorProvider } from './useAnchorProvider';
import idl from '@/lib/idl.json';

const PROGRAM_ID = new PublicKey('G1t1JfGR8P1izstt5NcWJ3h8Zzsan4Yrd5bR4LQKtihK');

export function useProgram() {
  const provider = useAnchorProvider();

  const program = useMemo(() => {
    if (!provider) {
      return null;
    }

    return new Program(idl as any, PROGRAM_ID, provider);
  }, [provider]);

  return program;
}
```

**Key Points:**
- Uses the IDL generated by Anchor
- Returns null if wallet not connected
- Provides type-safe program interface

### 6. Use in Components

Example: `src/components/CreateBounty.tsx`

```typescript
'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { BN } from '@coral-xyz/anchor';
import { useProgram } from '@/hooks/useProgram';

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
      // Derive PDAs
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

      // Call the program using Anchor's methods API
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
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input value={bountyId} onChange={(e) => setBountyId(e.target.value)} />
      <input value={rewardAmount} onChange={(e) => setRewardAmount(e.target.value)} />
      <input value={harnessKey} onChange={(e) => setHarnessKey(e.target.value)} />
      <button onClick={createBounty} disabled={loading || !program}>
        Create Bounty
      </button>
    </div>
  );
}
```

## Anchor Methods API

### Calling Instructions

```typescript
const tx = await program.methods
  .instructionName(arg1, arg2)
  .accounts({
    account1: pubkey1,
    account2: pubkey2,
  })
  .rpc();
```

**Breakdown:**
- `.methods` - Access instruction methods
- `.instructionName()` - Call specific instruction with args
- `.accounts()` - Provide account context
- `.rpc()` - Send transaction and return signature

### Fetching Accounts

```typescript
// Fetch single account
const bounty = await program.account.bounty.fetch(bountyPubkey);

// Fetch all accounts
const bounties = await program.account.bounty.all();

// Fetch with filters
const filtered = await program.account.bounty.all([
  {
    memcmp: {
      offset: 8,
      bytes: creatorPubkey.toBase58(),
    },
  },
]);
```

### Subscribing to Account Changes

```typescript
const subscriptionId = program.account.bounty.subscribe(
  bountyPubkey,
  (account) => {
    console.log('Bounty updated:', account);
  }
);

// Unsubscribe later
program.account.bounty.unsubscribe(subscriptionId);
```

## Working with PDAs

Program Derived Addresses (PDAs) are deterministic addresses:

```typescript
// Find PDA
const [pda, bump] = PublicKey.findProgramAddressSync(
  [
    Buffer.from('bounty'),
    creator.toBuffer(),
    Buffer.from(bountyId),
  ],
  programId
);

// Use in transaction
await program.methods
  .makeBounty(bountyId, amount, harness)
  .accounts({
    bounty: pda,  // Anchor derives bump automatically
    // ...
  })
  .rpc();
```

## Type Safety with IDL

The IDL provides TypeScript types:

```typescript
import { AiDataBounty } from '../target/types/ai_data_bounty';

const program = new Program<AiDataBounty>(idl, programId, provider);

// Now you get autocomplete and type checking!
const bounty = await program.account.bounty.fetch(pubkey);
// bounty.creator is typed as PublicKey
// bounty.rewardAmount is typed as BN
```

## Error Handling

```typescript
try {
  await program.methods.makeBounty(...).rpc();
} catch (error) {
  if (error.code === 6000) {
    console.error('Custom program error:', error.msg);
  } else if (error.message.includes('insufficient funds')) {
    console.error('Not enough SOL');
  } else {
    console.error('Unknown error:', error);
  }
}
```

## Environment Configuration

Create `.env.local`:

```env
# Frontend (public)
NEXT_PUBLIC_SOLANA_RPC_URL=http://localhost:8899
NEXT_PUBLIC_SOLANA_NETWORK=localnet

# Backend (private)
HARNESS_PRIVATE_KEY=your_base58_key
```

**Important:**
- `NEXT_PUBLIC_*` variables are exposed to browser
- Never put private keys in `NEXT_PUBLIC_*` variables
- Backend-only variables are safe in API routes

## Best Practices

### 1. Always Check Wallet Connection

```typescript
if (!wallet.publicKey || !program) {
  return <div>Please connect wallet</div>;
}
```

### 2. Use Loading States

```typescript
const [loading, setLoading] = useState(false);

const handleTransaction = async () => {
  setLoading(true);
  try {
    await program.methods...
  } finally {
    setLoading(false);
  }
};
```

### 3. Handle Errors Gracefully

```typescript
try {
  await program.methods...
} catch (error) {
  console.error('Transaction failed:', error);
  alert(`Error: ${error.message}`);
}
```

### 4. Use BN for Large Numbers

```typescript
import { BN } from '@coral-xyz/anchor';

// Correct
const amount = new BN(1000000000);

// Wrong - JavaScript numbers lose precision
const amount = 1000000000;
```

### 5. Memoize Expensive Computations

```typescript
const program = useMemo(() => {
  if (!provider) return null;
  return new Program(idl, programId, provider);
}, [provider]);
```

## Testing Integration

### Unit Tests

```typescript
import { useProgram } from '@/hooks/useProgram';
import { renderHook } from '@testing-library/react';

test('useProgram returns null when wallet not connected', () => {
  const { result } = renderHook(() => useProgram());
  expect(result.current).toBeNull();
});
```

### Integration Tests

```typescript
import { createBounty } from '@/lib/bounty';

test('creates bounty successfully', async () => {
  const tx = await createBounty({
    id: 'test',
    amount: 1000000000,
    harness: harnessKey,
  });
  
  expect(tx).toBeTruthy();
});
```

## Debugging Tips

### 1. Enable Anchor Logs

```typescript
const provider = new AnchorProvider(
  connection,
  wallet,
  { commitment: 'confirmed', preflightCommitment: 'confirmed' }
);
```

### 2. View Transaction Details

```typescript
const tx = await program.methods...rpc();
console.log(`View on explorer: https://explorer.solana.com/tx/${tx}?cluster=devnet`);
```

### 3. Simulate Transactions

```typescript
const simulation = await program.methods
  .makeBounty(...)
  .accounts({...})
  .simulate();

console.log('Simulation result:', simulation);
```

## Common Issues

### "Program not found"
- Ensure program is deployed
- Check PROGRAM_ID matches deployed program
- Verify RPC endpoint is correct

### "Wallet not connected"
- User must connect wallet first
- Check `wallet.publicKey` is not null

### "Transaction failed"
- Check account has enough SOL
- Verify all accounts are correct
- Check program logs for errors

### "Type errors with IDL"
- Regenerate IDL after program changes
- Copy IDL to `src/lib/idl.json`
- Restart TypeScript server

## Resources

- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)
- [Wallet Adapter Docs](https://github.com/solana-labs/wallet-adapter)
- [Next.js Documentation](https://nextjs.org/docs)
