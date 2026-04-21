#!/bin/bash

# AI Data Bounty Protocol - Setup Script
# This script automates the initial setup process

set -e

echo "🚀 AI Data Bounty Protocol - Setup"
echo "===================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo "📋 Checking prerequisites..."

command -v node >/dev/null 2>&1 || { echo -e "${RED}❌ Node.js is not installed${NC}"; exit 1; }
command -v yarn >/dev/null 2>&1 || { echo -e "${RED}❌ Yarn is not installed${NC}"; exit 1; }
command -v anchor >/dev/null 2>&1 || { echo -e "${RED}❌ Anchor is not installed${NC}"; exit 1; }
command -v solana >/dev/null 2>&1 || { echo -e "${RED}❌ Solana CLI is not installed${NC}"; exit 1; }

echo -e "${GREEN}✅ All prerequisites installed${NC}"
echo ""

# Install root dependencies
echo "📦 Installing root dependencies..."
yarn install
echo -e "${GREEN}✅ Root dependencies installed${NC}"
echo ""

# Install app dependencies
echo "📦 Installing app dependencies..."
cd app
yarn install
cd ..
echo -e "${GREEN}✅ App dependencies installed${NC}"
echo ""

# Generate harness keypair
echo "🔑 Generating harness keypair..."
if [ ! -f "harness-keypair.json" ]; then
    solana-keygen new --no-bip39-passphrase -o harness-keypair.json
    echo -e "${GREEN}✅ Harness keypair generated${NC}"
else
    echo -e "${YELLOW}⚠️  Harness keypair already exists, skipping${NC}"
fi
echo ""

# Get harness public key
HARNESS_PUBKEY=$(solana-keygen pubkey harness-keypair.json)
echo -e "${GREEN}Harness Public Key: ${HARNESS_PUBKEY}${NC}"
echo ""

# Setup environment file
echo "⚙️  Setting up environment..."
if [ ! -f "app/.env.local" ]; then
    cp app/.env.local.example app/.env.local
    
    # Get base58 private key
    HARNESS_PRIVATE_KEY=$(cat harness-keypair.json | jq -r '.' | tr -d '[]' | tr ',' ' ')
    
    # Update .env.local (this is a simplified version, manual editing may be needed)
    echo "NEXT_PUBLIC_SOLANA_RPC_URL=http://localhost:8899" > app/.env.local
    echo "NEXT_PUBLIC_SOLANA_NETWORK=localnet" >> app/.env.local
    echo "SOLANA_RPC_URL=http://localhost:8899" >> app/.env.local
    echo "HARNESS_PRIVATE_KEY=<REPLACE_WITH_BASE58_KEY>" >> app/.env.local
    echo "# OPENAI_API_KEY=sk-your-key" >> app/.env.local
    echo "# ANTHROPIC_API_KEY=sk-ant-your-key" >> app/.env.local
    
    echo -e "${GREEN}✅ Environment file created${NC}"
    echo -e "${YELLOW}⚠️  Please edit app/.env.local and add your HARNESS_PRIVATE_KEY${NC}"
else
    echo -e "${YELLOW}⚠️  Environment file already exists, skipping${NC}"
fi
echo ""

# Build Anchor program
echo "🔨 Building Anchor program..."
anchor build
echo -e "${GREEN}✅ Anchor program built${NC}"
echo ""

# Copy IDL to frontend
echo "📋 Copying IDL to frontend..."
cp target/idl/ai_data_bounty.json app/src/lib/idl.json
echo -e "${GREEN}✅ IDL copied${NC}"
echo ""

echo "✨ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Start local validator: ${GREEN}solana-test-validator${NC}"
echo "2. Deploy program: ${GREEN}anchor deploy${NC}"
echo "3. Run tests: ${GREEN}anchor test --skip-local-validator${NC}"
echo "4. Edit ${YELLOW}app/.env.local${NC} with your harness private key"
echo "5. Start frontend: ${GREEN}cd app && yarn dev${NC}"
echo ""
echo "📚 Documentation:"
echo "   - Quick Start: QUICKSTART.md"
echo "   - Full Guide: README.md"
echo "   - Architecture: ARCHITECTURE.md"
echo ""
echo "Happy building! 🎉"
