import { NextRequest, NextResponse } from 'next/server';
import { Connection, Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, Wallet } from '@coral-xyz/anchor';
import { getProgram } from '@/lib/anchor';
import bs58 from 'bs58';

// x402 Payment Protocol Configuration
const VERIFICATION_COST_LAMPORTS = 10_000_000; // 0.01 SOL
const HARNESS_KEYPAIR = Keypair.fromSecretKey(
  bs58.decode(process.env.HARNESS_PRIVATE_KEY || '')
);

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const bountyId = searchParams.get('bounty_id');
  const paymentTx = searchParams.get('payment_tx');

  if (!bountyId) {
    return NextResponse.json({ error: 'Missing bounty_id' }, { status: 400 });
  }

  // x402 Payment Required Response
  if (!paymentTx) {
    return NextResponse.json(
      {
        message: 'Payment Required',
        protocol: 'x402',
        cost: VERIFICATION_COST_LAMPORTS,
        paymentAddress: HARNESS_KEYPAIR.publicKey.toString(),
        instructions: 'Send payment and include transaction signature as payment_tx parameter',
      },
      { 
        status: 402,
        headers: {
          'X-Payment-Required': 'true',
          'X-Payment-Amount': VERIFICATION_COST_LAMPORTS.toString(),
          'X-Payment-Address': HARNESS_KEYPAIR.publicKey.toString(),
        }
      }
    );
  }

  // Verify payment was received
  const connection = new Connection(process.env.SOLANA_RPC_URL || 'http://localhost:8899');
  
  try {
    const txInfo = await connection.getTransaction(paymentTx, {
      maxSupportedTransactionVersion: 0,
    });

    if (!txInfo) {
      return NextResponse.json({ error: 'Payment transaction not found' }, { status: 400 });
    }

    // Verify payment amount
    const paymentReceived = txInfo.meta?.postBalances[1]! - txInfo.meta?.preBalances[1]!;
    if (paymentReceived < VERIFICATION_COST_LAMPORTS) {
      return NextResponse.json({ error: 'Insufficient payment' }, { status: 402 });
    }

    // Fetch bounty data
    const wallet = new Wallet(HARNESS_KEYPAIR);
    const provider = new AnchorProvider(connection, wallet, {});
    const program = getProgram(provider);

    const bountyPubkey = new PublicKey(bountyId);
    const bounty = await program.account.bounty.fetch(bountyPubkey);

    // Download data from IPFS
    const ipfsCid = bs58.encode(Buffer.from(bounty.dataHash));
    const ipfsData = await fetchFromIPFS(ipfsCid);

    // Run AI verification
    const isValid = await verifyWithAI(ipfsData);

    if (!isValid) {
      return NextResponse.json({ 
        verified: false, 
        message: 'Data failed AI verification' 
      });
    }

    // Execute verify_and_release on-chain
    const [vaultPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('vault'), bountyPubkey.toBuffer()],
      program.programId
    );

    const tx = await program.methods
      .verifyAndRelease()
      .accounts({
        bounty: bountyPubkey,
        harness: HARNESS_KEYPAIR.publicKey,
        vault: vaultPda,
        taker: bounty.taker,
        systemProgram: SystemProgram.programId,
      })
      .signers([HARNESS_KEYPAIR])
      .rpc();

    return NextResponse.json({
      verified: true,
      transactionSignature: tx,
      message: 'Bounty verified and payment released',
    });

  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ 
      error: 'Verification failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}

async function fetchFromIPFS(cid: string): Promise<any> {
  // In production, use IPFS gateway or local node
  const response = await fetch(`https://ipfs.io/ipfs/${cid}`);
  return response.json();
}

async function verifyWithAI(data: any): Promise<boolean> {
  // Call OpenAI/Anthropic API for verification
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    console.warn('No AI API key configured, skipping AI verification');
    return true; // For testing
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a data quality verifier. Analyze the provided data and respond with "VALID" or "INVALID".',
        },
        {
          role: 'user',
          content: JSON.stringify(data),
        },
      ],
    }),
  });

  const result = await response.json();
  const verdict = result.choices[0].message.content.trim();
  
  return verdict === 'VALID';
}
