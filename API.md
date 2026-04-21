# AI Data Bounty Protocol - API Documentation

## Smart Contract API

### Program ID
```
G1t1JfGR8P1izstt5NcWJ3h8Zzsan4Yrd5bR4LQKtihK
```

### Instructions

---

#### `make_bounty`

Creates a new bounty with escrowed reward funds.

**Parameters:**
- `bounty_id: String` - Unique identifier for the bounty
- `reward_amount: u64` - Reward in lamports (1 SOL = 1,000,000,000 lamports)
- `harness_key: Pubkey` - Public key of authorized AI verifier

**Accounts:**
- `bounty` (mut, init) - Bounty PDA account
- `creator` (mut, signer) - Bounty creator's wallet
- `vault` (mut) - Vault PDA for holding reward
- `system_program` - Solana System Program

**PDA Seeds:**
- Bounty: `["bounty", creator_pubkey, bounty_id]`
- Vault: `["vault", bounty_pubkey]`

**Example (TypeScript):**
```typescript
const [bountyPda] = PublicKey.findProgramAddressSync(
  [
    Buffer.from("bounty"),
    creator.publicKey.toBuffer(),
    Buffer.from("my-bounty-001"),
  ],
  programId
);

const [vaultPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("vault"), bountyPda.toBuffer()],
  programId
);

await program.methods
  .makeBounty(
    "my-bounty-001",
    new BN(0.5 * LAMPORTS_PER_SOL),
    harnessPublicKey
  )
  .accounts({
    bounty: bountyPda,
    creator: wallet.publicKey,
    vault: vaultPda,
    systemProgram: SystemProgram.programId,
  })
  .rpc();
```

**Errors:**
- Insufficient funds if creator doesn't have enough SOL
- Account already exists if bounty_id is reused

---

#### `submit_data`

Submits data hash (IPFS CID) to an existing bounty.

**Parameters:**
- `data_hash: [u8; 32]` - 32-byte hash of IPFS CID

**Accounts:**
- `bounty` (mut) - Bounty account to submit to
- `taker` (signer) - Data submitter's wallet

**Constraints:**
- Bounty must not be verified
- Bounty must not have existing submission

**Example (TypeScript):**
```typescript
import bs58 from 'bs58';

// Convert IPFS CID to 32-byte hash
const cidBytes = bs58.decode('QmYourIPFSCID...');
const dataHash = new Uint8Array(32);
dataHash.set(cidBytes.slice(0, 32));

await program.methods
  .submitData(Array.from(dataHash))
  .accounts({
    bounty: bountyPubkey,
    taker: wallet.publicKey,
  })
  .rpc();
```

**Errors:**
- `AlreadyVerified` - Bounty has already been verified
- `AlreadySubmitted` - Data has already been submitted

---

#### `verify_and_release`

Verifies submission and releases payment to taker. Must be signed by harness.

**Parameters:** None

**Accounts:**
- `bounty` (mut) - Bounty account to verify
- `harness` (signer) - Authorized verifier (must match bounty.harness_key)
- `vault` (mut) - Vault holding the reward
- `taker` (mut) - Recipient of the reward
- `system_program` - Solana System Program

**Constraints:**
- Must be signed by authorized harness
- Bounty must not be already verified
- Data must have been submitted

**Example (TypeScript):**
```typescript
await program.methods
  .verifyAndRelease()
  .accounts({
    bounty: bountyPubkey,
    harness: harnessKeypair.publicKey,
    vault: vaultPda,
    taker: takerPublicKey,
    systemProgram: SystemProgram.programId,
  })
  .signers([harnessKeypair])
  .rpc();
```

**Errors:**
- `UnauthorizedHarness` - Signer is not the authorized harness
- `AlreadyVerified` - Bounty has already been verified
- `NoSubmission` - No data has been submitted yet
- `InvalidTaker` - Taker account doesn't match submission

---

### Account Structures

#### Bounty Account

```rust
pub struct Bounty {
    pub creator: Pubkey,        // 32 bytes
    pub reward_amount: u64,     // 8 bytes
    pub harness_key: Pubkey,    // 32 bytes
    pub data_hash: [u8; 32],    // 32 bytes
    pub taker: Pubkey,          // 32 bytes
    pub is_verified: bool,      // 1 byte
    pub bump: u8,               // 1 byte
}
// Total: 138 bytes + 8 byte discriminator = 146 bytes
```

**Fetching (TypeScript):**
```typescript
const bounty = await program.account.bounty.fetch(bountyPubkey);

console.log({
  creator: bounty.creator.toString(),
  reward: bounty.rewardAmount.toNumber() / LAMPORTS_PER_SOL,
  harness: bounty.harnessKey.toString(),
  taker: bounty.taker.toString(),
  verified: bounty.isVerified,
});
```

**Fetching All Bounties:**
```typescript
const bounties = await program.account.bounty.all();

bounties.forEach(({ publicKey, account }) => {
  console.log(`Bounty ${publicKey.toString()}: ${account.rewardAmount} lamports`);
});
```

**Filtering:**
```typescript
// Get bounties by creator
const creatorBounties = await program.account.bounty.all([
  {
    memcmp: {
      offset: 8, // After discriminator
      bytes: creatorPublicKey.toBase58(),
    },
  },
]);

// Get unverified bounties
const unverifiedBounties = await program.account.bounty.all([
  {
    memcmp: {
      offset: 8 + 32 + 8 + 32 + 32 + 32, // Offset to is_verified
      bytes: bs58.encode([0]), // false
    },
  },
]);
```

---

## REST API (x402 Protocol)

### Base URL
```
http://localhost:3000/api  (development)
https://your-domain.com/api  (production)
```

---

### `GET /api/verify`

Verifies bounty data using AI and releases payment.

#### Request (No Payment)

```http
GET /api/verify?bounty_id=<BOUNTY_PUBKEY>
```

**Query Parameters:**
- `bounty_id` (required) - Public key of bounty account

**Response: 402 Payment Required**
```json
{
  "message": "Payment Required",
  "protocol": "x402",
  "cost": 10000000,
  "paymentAddress": "HarnessPublicKey...",
  "instructions": "Send payment and include transaction signature as payment_tx parameter"
}
```

**Headers:**
```
X-Payment-Required: true
X-Payment-Amount: 10000000
X-Payment-Address: HarnessPublicKey...
```

---

#### Request (With Payment)

```http
GET /api/verify?bounty_id=<BOUNTY_PUBKEY>&payment_tx=<TX_SIGNATURE>
```

**Query Parameters:**
- `bounty_id` (required) - Public key of bounty account
- `payment_tx` (required) - Transaction signature of payment to harness

**Response: 200 OK**
```json
{
  "verified": true,
  "transactionSignature": "5Xj7...",
  "message": "Bounty verified and payment released"
}
```

**Response: 400 Bad Request**
```json
{
  "error": "Payment transaction not found"
}
```

**Response: 402 Payment Required**
```json
{
  "error": "Insufficient payment"
}
```

**Response: 500 Internal Server Error**
```json
{
  "error": "Verification failed",
  "details": "AI verification returned invalid"
}
```

---

#### Example Flow (cURL)

```bash
# Step 1: Request verification (no payment)
curl "http://localhost:3000/api/verify?bounty_id=BountyPubkey123..."

# Response: 402 Payment Required
# {
#   "cost": 10000000,
#   "paymentAddress": "HarnessPubkey..."
# }

# Step 2: Send payment to harness
solana transfer HarnessPubkey... 0.01

# Step 3: Request verification with payment proof
curl "http://localhost:3000/api/verify?bounty_id=BountyPubkey123...&payment_tx=TxSignature456..."

# Response: 200 OK
# {
#   "verified": true,
#   "transactionSignature": "VerifyTx789..."
# }
```

---

#### Example Flow (JavaScript)

```javascript
// Step 1: Request verification
const response1 = await fetch(
  `http://localhost:3000/api/verify?bounty_id=${bountyPubkey}`
);

if (response1.status === 402) {
  const paymentInfo = await response1.json();
  console.log('Payment required:', paymentInfo.cost, 'lamports');
  
  // Step 2: Send payment
  const paymentTx = await connection.sendTransaction(
    new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: new PublicKey(paymentInfo.paymentAddress),
        lamports: paymentInfo.cost,
      })
    ),
    [wallet]
  );
  
  await connection.confirmTransaction(paymentTx);
  
  // Step 3: Request verification with payment
  const response2 = await fetch(
    `http://localhost:3000/api/verify?bounty_id=${bountyPubkey}&payment_tx=${paymentTx}`
  );
  
  const result = await response2.json();
  console.log('Verification result:', result);
}
```

---

## Frontend Components API

### `<WalletProvider>`

Wraps the app with Solana wallet context.

**Props:** None

**Usage:**
```tsx
import { WalletProvider } from '@/components/WalletProvider';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
```

---

### `<CreateBounty>`

UI component for creating bounties.

**Props:** None

**State:**
- `bountyId: string` - Unique bounty identifier
- `rewardAmount: string` - Reward in SOL
- `harnessKey: string` - Harness public key

**Usage:**
```tsx
import { CreateBounty } from '@/components/CreateBounty';

<CreateBounty />
```

---

### `<SubmitData>`

UI component for submitting data to bounties.

**Props:** None

**State:**
- `bountyAddress: string` - Bounty public key
- `ipfsCid: string` - IPFS content identifier

**Usage:**
```tsx
import { SubmitData } from '@/components/SubmitData';

<SubmitData />
```

---

### `<BountyList>`

Displays all bounties from the program.

**Props:** None

**Usage:**
```tsx
import { BountyList } from '@/components/BountyList';

<BountyList />
```

---

## Utility Functions

### `getProgram(provider: AnchorProvider)`

Returns configured Anchor program instance.

```typescript
import { getProgram } from '@/lib/anchor';
import { AnchorProvider } from '@coral-xyz/anchor';

const provider = new AnchorProvider(connection, wallet, {});
const program = getProgram(provider);
```

---

## Error Codes

### Smart Contract Errors

| Code | Name | Description |
|------|------|-------------|
| 6000 | AlreadyVerified | Bounty has already been verified |
| 6001 | AlreadySubmitted | Data has already been submitted |
| 6002 | UnauthorizedHarness | Only the authorized harness can verify |
| 6003 | NoSubmission | No data has been submitted yet |
| 6004 | InvalidTaker | Invalid taker account |

### API Errors

| Status | Error | Description |
|--------|-------|-------------|
| 400 | Missing bounty_id | bounty_id parameter is required |
| 400 | Payment transaction not found | payment_tx signature is invalid |
| 402 | Payment Required | No payment provided |
| 402 | Insufficient payment | Payment amount is too low |
| 500 | Verification failed | AI verification or on-chain transaction failed |

---

## Rate Limits

### RPC Endpoints
- Localnet: Unlimited
- Devnet: ~100 requests/second
- Mainnet: Depends on RPC provider

### API Endpoints
- Development: Unlimited
- Production: Configure rate limiting as needed

---

## Webhooks (Future)

Coming soon: Webhook notifications for bounty events.

```json
{
  "event": "bounty.verified",
  "bountyId": "BountyPubkey...",
  "taker": "TakerPubkey...",
  "amount": 500000000,
  "timestamp": 1234567890
}
```

---

## SDK (Future)

Coming soon: JavaScript/TypeScript SDK for easier integration.

```typescript
import { BountyClient } from '@ai-data-bounty/sdk';

const client = new BountyClient(connection, wallet);

// Create bounty
const bounty = await client.createBounty({
  id: 'my-bounty',
  reward: 0.5,
  harness: harnessKey,
});

// Submit data
await bounty.submitData(ipfsCid);

// Verify (as harness)
await bounty.verify();
```
