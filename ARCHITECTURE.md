# AI Data Bounty Protocol - Technical Architecture

## Overview

The AI Data Bounty Protocol is a three-layer system combining blockchain smart contracts, decentralized storage, and AI verification services.

## Layer 1: Blockchain (Solana/Anchor)

### Program Architecture

```
programs/ai-data-bounty/src/
├── lib.rs              # Program entry point
├── state.rs            # Account structures
└── instructions/
    ├── mod.rs          # Instruction exports
    ├── make.rs         # Bounty creation
    ├── submit.rs       # Data submission
    └── verify.rs       # Verification & payment
```

### Account Structure

#### Bounty PDA
- **Seeds**: `["bounty", creator_pubkey, bounty_id]`
- **Size**: 138 bytes
- **Rent**: ~0.001 SOL

#### Vault PDA
- **Seeds**: `["vault", bounty_pubkey]`
- **Purpose**: Escrow for reward funds
- **Type**: System account (native SOL)

### State Transitions

```
┌─────────────┐
│  CREATED    │  make_bounty()
│             │  - Creator deposits reward
│  taker: ∅   │  - Sets harness_key
│  verified: ✗│
└──────┬──────┘
       │
       │ submit_data()
       ▼
┌─────────────┐
│  SUBMITTED  │
│             │  - Taker uploads IPFS CID
│  taker: Set │  - Hash stored on-chain
│  verified: ✗│
└──────┬──────┘
       │
       │ verify_and_release()
       ▼
┌─────────────┐
│  VERIFIED   │
│             │  - Harness signs verification
│  taker: Set │  - Funds released to taker
│  verified: ✓│
└─────────────┘
```

### Security Model

1. **PDA Ownership**
   - All accounts owned by program
   - Prevents external manipulation

2. **Signer Verification**
   - Creator signs make_bounty
   - Taker signs submit_data
   - Harness signs verify_and_release

3. **Constraint Checks**
   - No duplicate submissions
   - No verification before submission
   - Only authorized harness can verify

## Layer 2: Frontend (Next.js 15)

### Application Structure

```
app/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with wallet provider
│   │   ├── page.tsx            # Main UI
│   │   ├── globals.css         # Styling
│   │   └── api/
│   │       └── verify/
│   │           └── route.ts    # x402 endpoint
│   ├── components/
│   │   ├── WalletProvider.tsx  # Solana wallet setup
│   │   ├── CreateBounty.tsx    # Bounty creation UI
│   │   ├── SubmitData.tsx      # Data submission UI
│   │   └── BountyList.tsx      # Display bounties
│   └── lib/
│       ├── anchor.ts           # Program interface
│       └── idl.json            # Program IDL
├── package.json
├── tsconfig.json
└── next.config.ts
```

### Wallet Integration Flow

```
User Opens App
     │
     ▼
┌─────────────────┐
│ WalletProvider  │ Initializes connection
│  - ConnectionProvider
│  - WalletProvider
│  - WalletModalProvider
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  User Connects  │ Phantom/Solflare
│   Wallet        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Components     │ Access wallet via hooks
│  - useWallet()
│  - useConnection()
└─────────────────┘
```

### Transaction Building

```typescript
// Example: Creating a bounty
const [bountyPda] = PublicKey.findProgramAddressSync(
  [Buffer.from('bounty'), creator.toBuffer(), Buffer.from(id)],
  programId
);

const [vaultPda] = PublicKey.findProgramAddressSync(
  [Buffer.from('vault'), bountyPda.toBuffer()],
  programId
);

await program.methods
  .makeBounty(id, amount, harnessKey)
  .accounts({
    bounty: bountyPda,
    creator: wallet.publicKey,
    vault: vaultPda,
    systemProgram: SystemProgram.programId,
  })
  .rpc();
```

## Layer 3: x402 Payment Protocol

### Protocol Flow

```
┌─────────────┐
│ AI Agent    │
└──────┬──────┘
       │
       │ GET /api/verify?bounty_id=X
       ▼
┌─────────────────────┐
│  Next.js API Route  │
│                     │
│  No payment_tx?     │
│  Return 402         │
└──────┬──────────────┘
       │
       │ 402 Payment Required
       │ {cost: 0.01 SOL, address: ...}
       ▼
┌─────────────┐
│ AI Agent    │ Sends payment
│             │ to harness address
└──────┬──────┘
       │
       │ GET /api/verify?bounty_id=X&payment_tx=Y
       ▼
┌─────────────────────┐
│  Verify Payment     │
│  1. Check tx exists │
│  2. Verify amount   │
│  3. Confirm receipt │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│  Fetch from IPFS    │
│  Download data      │
│  using CID          │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│  AI Verification    │
│  - OpenAI API       │
│  - Anthropic API    │
│  - Custom models    │
└──────┬──────────────┘
       │
       │ If VALID
       ▼
┌─────────────────────┐
│  On-Chain Release   │
│  Harness signs      │
│  verify_and_release │
└──────┬──────────────┘
       │
       ▼
┌─────────────┐
│  Response   │
│  {verified: true,
│   tx: ...}  │
└─────────────┘
```

### Payment Verification

```typescript
// 1. Fetch transaction
const txInfo = await connection.getTransaction(paymentTx);

// 2. Calculate payment amount
const received = txInfo.meta.postBalances[1] - 
                 txInfo.meta.preBalances[1];

// 3. Verify minimum payment
if (received < VERIFICATION_COST) {
  return 402; // Insufficient payment
}
```

### AI Verification Interface

```typescript
interface VerificationResult {
  isValid: boolean;
  confidence: number;
  reasoning: string;
}

async function verifyWithAI(data: any): Promise<VerificationResult> {
  // Call AI API
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: 'Verify data quality...' },
        { role: 'user', content: JSON.stringify(data) },
      ],
    }),
  });
  
  // Parse and return result
  return parseAIResponse(response);
}
```

## Data Flow

### Complete Transaction Flow

```
1. Creator Creates Bounty
   ┌──────────────────────────────────────┐
   │ Frontend → Smart Contract            │
   │ - make_bounty(id, amount, harness)   │
   │ - SOL transferred to vault           │
   └──────────────────────────────────────┘

2. Taker Submits Data
   ┌──────────────────────────────────────┐
   │ Taker uploads to IPFS                │
   │ Gets CID: QmXxx...                   │
   └──────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ Frontend → Smart Contract            │
   │ - submit_data(hash)                  │
   │ - CID stored on-chain                │
   └──────────────────────────────────────┘

3. AI Agent Verifies
   ┌──────────────────────────────────────┐
   │ Agent → x402 API                     │
   │ - GET /api/verify?bounty_id=X        │
   │ - Receives 402 Payment Required      │
   └──────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ Agent pays harness                   │
   │ - Sends 0.01 SOL                     │
   │ - Gets tx signature                  │
   └──────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ Agent → x402 API (with payment)      │
   │ - GET /api/verify?...&payment_tx=Y   │
   └──────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ Backend verifies payment             │
   │ - Checks transaction                 │
   │ - Downloads from IPFS                │
   │ - Runs AI verification               │
   └──────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ Backend → Smart Contract             │
   │ - verify_and_release()               │
   │ - Signed by harness keypair          │
   │ - Funds released to taker            │
   └──────────────────────────────────────┘
```

## Performance Considerations

### Solana Transaction Costs

- **make_bounty**: ~0.00001 SOL (signature) + reward amount
- **submit_data**: ~0.00001 SOL (signature)
- **verify_and_release**: ~0.00001 SOL (signature)

### Scalability

- **Transactions per second**: Solana supports 65,000 TPS
- **Parallel processing**: Multiple bounties can be processed simultaneously
- **IPFS**: Decentralized storage scales horizontally

### Optimization Strategies

1. **Batch Operations**
   - Group multiple verifications
   - Reduce transaction overhead

2. **Caching**
   - Cache bounty data in frontend
   - Reduce RPC calls

3. **IPFS Pinning**
   - Pin important data
   - Use local IPFS node for speed

## Security Architecture

### Threat Model

1. **Unauthorized Payment Release**
   - Mitigation: Harness signature required
   - Only authorized key can verify

2. **Data Tampering**
   - Mitigation: IPFS content addressing
   - Hash stored on-chain

3. **Payment Fraud**
   - Mitigation: On-chain verification
   - Transaction confirmation required

4. **Replay Attacks**
   - Mitigation: Nonce in transactions
   - State checks prevent re-verification

### Key Management

```
┌─────────────────────────────────────┐
│  Harness Private Key                │
│  - Stored in .env (never committed) │
│  - Used only by backend API         │
│  - Rotatable if compromised         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  User Wallets                       │
│  - Managed by wallet extensions     │
│  - Private keys never exposed       │
│  - Sign transactions locally        │
└─────────────────────────────────────┘
```

## Monitoring and Observability

### Metrics to Track

1. **On-Chain**
   - Total bounties created
   - Total value locked
   - Verification success rate

2. **API**
   - x402 payment success rate
   - AI verification latency
   - Error rates

3. **Frontend**
   - Wallet connection rate
   - Transaction success rate
   - User engagement

### Logging Strategy

```typescript
// Structured logging
logger.info('Bounty created', {
  bountyId: id,
  creator: creator.toString(),
  amount: amount.toString(),
  timestamp: Date.now(),
});

logger.info('Verification completed', {
  bountyId: id,
  verified: true,
  aiModel: 'gpt-4',
  latency: 1234,
});
```

## Deployment Architecture

### Development
```
Local Machine
├── solana-test-validator (localhost:8899)
├── Next.js dev server (localhost:3000)
└── IPFS daemon (localhost:5001)
```

### Production
```
┌─────────────────────────────────────┐
│  Solana Mainnet                     │
│  - Program deployed                 │
│  - RPC via Helius/QuickNode         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Vercel/AWS                         │
│  - Next.js app                      │
│  - API routes                       │
│  - Environment variables            │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  IPFS                               │
│  - Pinata/Web3.Storage              │
│  - Decentralized storage            │
└─────────────────────────────────────┘
```

## Future Architecture Enhancements

1. **Decentralized Harness Network**
   - Multiple verifiers
   - Consensus mechanism
   - Reputation system

2. **Cross-Chain Support**
   - Bridge to Ethereum
   - Multi-chain bounties

3. **Advanced AI Integration**
   - On-chain ML models
   - Verifiable computation

4. **Governance**
   - DAO for protocol upgrades
   - Community-driven parameters
