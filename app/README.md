# AI Data Bounty - Next.js Frontend

This is the Next.js frontend for the AI Data Bounty Protocol, built with the App Router and integrated with Anchor/Solana.

## Architecture

### Anchor + Next.js Integration

This app follows the recommended pattern for integrating Anchor with Next.js:

1. **WalletProvider** - Wraps the app with Solana wallet context
2. **useAnchorProvider** - Custom hook that creates an Anchor provider from wallet adapter
3. **useProgram** - Custom hook that returns the Anchor program instance
4. **Components** - Use the hooks to interact with the smart contract

### File Structure

```
app/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with WalletProvider
│   │   ├── page.tsx            # Main page
│   │   ├── globals.css         # Global styles
│   │   └── api/
│   │       └── verify/
│   │           └── route.ts    # x402 verification endpoint
│   ├── components/
│   │   ├── WalletProvider.tsx  # Solana wallet setup
│   │   ├── CreateBounty.tsx    # Create bounty UI
│   │   ├── SubmitData.tsx      # Submit data UI
│   │   └── BountyList.tsx      # Display bounties
│   ├── hooks/
│   │   ├── useAnchorProvider.ts # Anchor provider hook
│   │   └── useProgram.ts        # Program instance hook
│   └── lib/
│       ├── anchor.ts           # Anchor utilities
│       └── idl.json            # Program IDL (generated)
├── package.json
├── tsconfig.json
└── next.config.ts
```

## Setup

### 1. Install Dependencies

```bash
yarn install
```

### 2. Configure Environment

Copy the example environment file:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your configuration:

```env
NEXT_PUBLIC_SOLANA_RPC_URL=http://localhost:8899
NEXT_PUBLIC_SOLANA_NETWORK=localnet
HARNESS_PRIVATE_KEY=your_base58_key
```

### 3. Generate IDL

After building the Anchor program, copy the IDL:

```bash
cp ../target/idl/ai_data_bounty.json src/lib/idl.json
```

### 4. Start Development Server

```bash
yarn dev
```

Visit http://localhost:3000

## Usage

### Using the Custom Hooks

The recommended way to interact with the Anchor program:

```typescript
import { useProgram } from '@/hooks/useProgram';
import { useWallet } from '@solana/wallet-adapter-react';
import { BN } from '@coral-xyz/anchor';

function MyComponent() {
  const program = useProgram();
  const wallet = useWallet();

  const createBounty = async () => {
    if (!program || !wallet.publicKey) return;

    // Use Anchor's methods API
    const tx = await program.methods
      .makeBounty(
        "my-bounty",
        new BN(1000000000),
        harnessKey
      )
      .accounts({
        bounty: bountyPda,
        creator: wallet.publicKey,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
  };
}
```

### Fetching Accounts

```typescript
// Fetch all bounties
const bounties = await program.account.bounty.all();

// Fetch specific bounty
const bounty = await program.account.bounty.fetch(bountyPubkey);

// Filter bounties
const unverified = await program.account.bounty.all([
  {
    memcmp: {
      offset: 8 + 32 + 8 + 32 + 32 + 32,
      bytes: bs58.encode([0]), // is_verified = false
    },
  },
]);
```

## Components

### WalletProvider

Provides Solana wallet context to the entire app.

```tsx
<WalletProvider>
  <App />
</WalletProvider>
```

### CreateBounty

UI for creating new bounties. Uses `useProgram()` hook.

### SubmitData

UI for submitting data to bounties. Uses `useProgram()` hook.

### BountyList

Displays all bounties from the program. Uses `useProgram()` hook.

## API Routes

### POST /api/verify

x402 payment protocol endpoint for AI verification.

See [API.md](../API.md) for full documentation.

## Development Tips

### Hot Reload

The app supports hot reload. Changes to components will reflect immediately.

### Debugging

Open browser console to see transaction logs and errors.

### Testing Transactions

Use Solana Explorer to view transactions:
- Localnet: http://explorer.solana.com/?cluster=custom&customUrl=http://localhost:8899
- Devnet: http://explorer.solana.com/?cluster=devnet

## Building for Production

```bash
yarn build
yarn start
```

## Deployment

### Vercel (Recommended)

```bash
vercel deploy
```

Set environment variables in Vercel dashboard.

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build
CMD ["yarn", "start"]
```

## Troubleshooting

### "Program not found"
- Ensure the program is deployed
- Check PROGRAM_ID in `src/hooks/useProgram.ts`
- Verify RPC endpoint is correct

### "Wallet not connected"
- Install Phantom or Solflare wallet
- Click "Select Wallet" button
- Approve connection

### "Transaction failed"
- Check you have enough SOL
- Verify all accounts are correct
- Check browser console for errors

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Wallet Adapter](https://github.com/solana-labs/wallet-adapter)
