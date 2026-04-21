# AI Data Bounty Protocol

A decentralized protocol for AI data verification using Solana blockchain and the x402 payment protocol. This system enables creators to post bounties for AI-verified data submissions, with automated payment release upon successful verification.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    AI Data Bounty Protocol                   │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐      ┌───────────┐ │
│  │   Creator    │─────▶│   Bounty     │◀─────│   Taker   │ │
│  │  (Maker)     │      │   Smart      │      │  (User)   │ │
│  └──────────────┘      │  Contract    │      └───────────┘ │
│         │              └──────────────┘             │       │
│         │                     │                     │       │
│         │                     ▼                     │       │
│         │              ┌──────────────┐             │       │
│         └─────────────▶│    Vault     │◀────────────┘       │
│                        │   (Escrow)   │                     │
│                        └──────────────┘                     │
│                               │                             │
│                               ▼                             │
│                        ┌──────────────┐                     │
│                        │   Harness    │                     │
│                        │ (AI Verifier)│                     │
│                        └──────────────┘                     │
│                               │                             │
│                               ▼                             │
│                        ┌──────────────┐                     │
│                        │  x402 API    │                     │
│                        │  (Next.js)   │                     │
│                        └──────────────┘                     │
│                               │                             │
│                        ┌──────┴──────┐                      │
│                        ▼             ▼                      │
│                   ┌────────┐    ┌────────┐                 │
│                   │  IPFS  │    │   AI   │                 │
│                   │ Storage│    │  APIs  │                 │
│                   └────────┘    └────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

## System Components

### 1. Smart Contract (Anchor/Rust)

Located in `programs/ai-data-bounty/src/`

#### State Structure (`state.rs`)
```rust
pub struct Bounty {
    pub creator: Pubkey,        // The bounty creator
    pub reward_amount: u64,     // Reward in lamports
    pub harness_key: Pubkey,    // Authorized AI verifier
    pub data_hash: [u8; 32],    // IPFS CID as bytes
    pub taker: Pubkey,          // Data submitter
    pub is_verified: bool,      // Verification status
    pub bump: u8,               // PDA bump seed
}
```

#### Instructions

1. **make_bounty** - Creator initializes bounty
   - Creates PDA for bounty account
   - Transfers reward to vault
   - Sets harness key for verification

2. **submit_data** - User submits data
   - Stores IPFS CID hash
   - Records submitter address
   - Prevents duplicate submissions

3. **verify_and_release** - Harness verifies and pays
   - Must be signed by harness_key
   - Transfers funds from vault to taker
   - Marks bounty as verified

### 2. Frontend (Next.js App Router)

Located in `app/src/`

#### Key Components

- **WalletProvider** - Solana wallet integration (Phantom, Solflare)
- **CreateBounty** - UI for creating new bounties
- **SubmitData** - UI for submitting data to bounties
- **BountyList** - Display all active bounties

#### Wallet Integration

Uses `@solana/wallet-adapter-react` for seamless wallet connection:
- Phantom Wallet
- Solflare Wallet
- Auto-connect on page load

### 3. x402 Payment Protocol API

Located in `app/src/app/api/verify/route.ts`

#### How x402 Works

1. **Initial Request** (No Payment)
   ```
   GET /api/verify?bounty_id=<address>
   ```
   Response: `402 Payment Required`
   ```json
   {
     "protocol": "x402",
     "cost": 10000000,
     "paymentAddress": "HarnessPublicKey..."
   }
   ```

2. **Request with Payment**
   ```
   GET /api/verify?bounty_id=<address>&payment_tx=<signature>
   ```
   
3. **Verification Process**
   - Verify payment transaction
   - Fetch data from IPFS
   - Run AI verification (OpenAI/Anthropic)
   - Execute on-chain verification if valid
   - Release payment to taker

## Setup Instructions

### Prerequisites

- Node.js 18+ and Yarn
- Rust and Anchor CLI
- Solana CLI tools
- 24GB RAM (recommended)

### 1. Install Dependencies

```bash
# Install Anchor dependencies
yarn install

# Install Next.js app dependencies
cd app
yarn install
cd ..
```

### 2. Configure Environment

```bash
# Copy environment template
cp app/.env.example app/.env

# Generate harness keypair
solana-keygen new --no-bip39-passphrase -o harness-keypair.json

# Get the base58 private key
solana-keygen pubkey harness-keypair.json
```

Edit `app/.env`:
```env
SOLANA_RPC_URL=http://localhost:8899
HARNESS_PRIVATE_KEY=<your_base58_private_key>
OPENAI_API_KEY=sk-your-key
```

### 3. Build and Deploy Smart Contract

```bash
# Start local validator
solana-test-validator

# Build program
anchor build

# Deploy to localnet
anchor deploy

# Run tests
anchor test
```

### 4. Generate IDL for Frontend

```bash
# Copy IDL to app
cp target/idl/ai_data_bounty.json app/src/lib/idl.json
```

### 5. Start Frontend

```bash
cd app
yarn dev
```

Visit `http://localhost:3000`

## Usage Flow

### Creating a Bounty

1. Connect your Solana wallet
2. Click "Create Bounty"
3. Enter:
   - Bounty ID (unique identifier)
   - Reward amount (in SOL)
   - Harness public key (AI verifier)
4. Approve transaction
5. Funds are escrowed in vault

### Submitting Data

1. Upload your data to IPFS
2. Get the IPFS CID
3. Enter bounty address and CID
4. Submit transaction
5. Data hash is recorded on-chain

### AI Verification (Automated)

1. AI agent calls `/api/verify?bounty_id=<address>`
2. Receives 402 Payment Required
3. Sends payment to harness address
4. Calls API again with payment proof
5. Backend:
   - Downloads data from IPFS
   - Runs AI verification
   - Signs on-chain verification
   - Releases payment to taker

## Testing

### Unit Tests

```bash
anchor test
```

### Integration Tests

Located in `tests/ai-data-bounty.ts`

Tests cover:
- Bounty creation
- Data submission
- Verification and payment release
- Error cases (unauthorized, duplicate submissions)

## Security Considerations

1. **Harness Key Protection**
   - Store private key securely
   - Use environment variables
   - Never commit to version control

2. **Payment Verification**
   - Always verify payment amount
   - Check transaction confirmation
   - Validate payment recipient

3. **Data Integrity**
   - IPFS ensures content addressing
   - On-chain hash prevents tampering
   - AI verification adds quality layer

4. **Access Control**
   - Only harness can verify
   - Only creator can set harness
   - Prevents unauthorized releases

## API Reference

### Smart Contract

#### `make_bounty(bounty_id: String, reward_amount: u64, harness_key: Pubkey)`
Creates a new bounty with escrowed funds.

#### `submit_data(data_hash: [u8; 32])`
Submits data hash (IPFS CID) to bounty.

#### `verify_and_release()`
Verifies data and releases payment (harness only).

### REST API

#### `GET /api/verify?bounty_id=<address>`
Returns 402 Payment Required with payment details.

#### `GET /api/verify?bounty_id=<address>&payment_tx=<signature>`
Verifies payment, runs AI check, releases funds.

## Deployment

### Devnet

```bash
# Configure for devnet
solana config set --url devnet

# Airdrop SOL for testing
solana airdrop 2

# Deploy
anchor deploy --provider.cluster devnet
```

### Mainnet

1. Update `Anchor.toml` with mainnet cluster
2. Fund deployment wallet
3. Deploy with `anchor deploy --provider.cluster mainnet`
4. Update frontend environment variables

## Troubleshooting

### "Insufficient funds" error
- Ensure wallet has enough SOL
- Check reward amount + transaction fees

### "Unauthorized harness" error
- Verify harness keypair matches bounty
- Check environment variable configuration

### IPFS fetch fails
- Verify CID is valid
- Check IPFS gateway availability
- Consider using local IPFS node

## Future Enhancements

- Multi-token support (USDC, custom SPL tokens)
- Dispute resolution mechanism
- Reputation system for takers
- Batch verification for multiple submissions
- Advanced AI model selection
- Decentralized harness network

## License

ISC

## Contributing

Contributions welcome! Please open an issue or PR.
# ai-data-bounty
