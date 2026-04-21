# AI Data Bounty Protocol - Quick Start Guide

Get up and running in 10 minutes.

## Prerequisites Check

```bash
# Check installations
node --version    # Should be 18+
yarn --version
anchor --version  # Should be 0.30+
solana --version
```

If missing, install:
- Node.js: https://nodejs.org/
- Yarn: `npm install -g yarn`
- Anchor: https://www.anchor-lang.com/docs/installation
- Solana: https://docs.solana.com/cli/install-solana-cli-tools

## Step 1: Clone and Install (2 min)

```bash
# Install root dependencies
yarn install

# Install app dependencies
cd app
yarn install
cd ..
```

## Step 2: Start Local Validator (1 min)

```bash
# Terminal 1: Start validator
solana-test-validator

# Keep this running!
```

## Step 3: Build and Deploy Contract (3 min)

```bash
# Terminal 2: Build program
anchor build

# Deploy to localnet
anchor deploy

# Run tests to verify
anchor test --skip-local-validator
```

You should see:
```
✓ Creates a bounty
✓ Submits data to bounty
✓ Verifies and releases payment
✓ Fails when unauthorized harness tries to verify
✓ Fails when submitting data twice
```

## Step 4: Configure Environment (2 min)

```bash
# Generate harness keypair
solana-keygen new --no-bip39-passphrase -o harness-keypair.json

# Get the private key in base58
cat harness-keypair.json
```

Create `app/.env`:
```env
SOLANA_RPC_URL=http://localhost:8899
NEXT_PUBLIC_SOLANA_NETWORK=localnet
HARNESS_PRIVATE_KEY=<paste_your_base58_key_here>
OPENAI_API_KEY=sk-your-key-optional
```

## Step 5: Generate IDL (1 min)

```bash
# Copy IDL to frontend
cp target/idl/ai_data_bounty.json app/src/lib/idl.json
```

## Step 6: Start Frontend (1 min)

```bash
# Terminal 3: Start Next.js
cd app
yarn dev
```

Visit: http://localhost:3000

## Step 7: Test the Flow

### 7.1 Connect Wallet
1. Click "Select Wallet"
2. Choose Phantom or create a new wallet
3. Approve connection

### 7.2 Get Test SOL
```bash
# In Terminal 4
solana airdrop 2
```

### 7.3 Create a Bounty
1. Fill in the form:
   - Bounty ID: `my-first-bounty`
   - Reward: `0.1` SOL
   - Harness Key: (paste harness public key from step 4)
2. Click "Create Bounty"
3. Approve transaction in wallet

### 7.4 Submit Data
1. Upload a file to IPFS (or use test CID: `QmTest123...`)
2. Enter bounty address (from previous step)
3. Enter IPFS CID
4. Click "Submit Data"

### 7.5 Verify (API Test)
```bash
# Get bounty address from UI
curl "http://localhost:3000/api/verify?bounty_id=<BOUNTY_ADDRESS>"

# Should return 402 Payment Required
```

## Common Issues

### "Insufficient funds"
```bash
solana airdrop 2
```

### "Program not found"
```bash
# Rebuild and redeploy
anchor build
anchor deploy
```

### "Wallet not connected"
- Install Phantom: https://phantom.app/
- Or use Solflare: https://solflare.com/

### "Transaction failed"
- Check validator is running
- Check you have enough SOL
- Check logs in terminal

## Next Steps

1. Read [README.md](./README.md) for full documentation
2. Read [ARCHITECTURE.md](./ARCHITECTURE.md) for technical details
3. Explore the code in `programs/` and `app/src/`
4. Customize for your use case

## Development Workflow

```bash
# Terminal 1: Validator
solana-test-validator

# Terminal 2: Watch and rebuild
anchor build --watch

# Terminal 3: Frontend
cd app && yarn dev

# Terminal 4: Testing
anchor test --skip-local-validator
```

## Deployment to Devnet

```bash
# Configure devnet
solana config set --url devnet

# Airdrop devnet SOL
solana airdrop 2

# Deploy
anchor deploy --provider.cluster devnet

# Update app/.env
SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_SOLANA_NETWORK=devnet
```

## Resources

- Solana Docs: https://docs.solana.com/
- Anchor Docs: https://www.anchor-lang.com/
- Next.js Docs: https://nextjs.org/docs
- Wallet Adapter: https://github.com/solana-labs/wallet-adapter

## Support

- Check logs in all terminals
- Read error messages carefully
- Consult README.md for detailed info
- Check Solana Explorer: https://explorer.solana.com/?cluster=custom&customUrl=http://localhost:8899

Happy building! 🚀
