import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import { AiDataBounty } from "../target/types/ai_data_bounty";
import { PublicKey, SystemProgram, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { assert } from "chai";

describe("ai-data-bounty", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AiDataBounty as Program<AiDataBounty>;
  
  const creator = provider.wallet;
  const taker = Keypair.generate();
  const harness = Keypair.generate();
  
  const bountyId = "test-bounty-001";
  const rewardAmount = new BN(0.1 * LAMPORTS_PER_SOL);
  
  let bountyPda: PublicKey;
  let vaultPda: PublicKey;
  let bountyBump: number;
  let vaultBump: number;

  before(async () => {
    // Airdrop to taker and harness for testing
    const airdropTaker = await provider.connection.requestAirdrop(
      taker.publicKey,
      LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropTaker);

    const airdropHarness = await provider.connection.requestAirdrop(
      harness.publicKey,
      LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdropHarness);

    // Derive PDAs
    [bountyPda, bountyBump] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("bounty"),
        creator.publicKey.toBuffer(),
        Buffer.from(bountyId),
      ],
      program.programId
    );

    [vaultPda, vaultBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), bountyPda.toBuffer()],
      program.programId
    );
  });

  it("Creates a bounty", async () => {
    const tx = await program.methods
      .makeBounty(bountyId, rewardAmount, harness.publicKey)
      .accounts({
        bounty: bountyPda,
        creator: creator.publicKey,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    console.log("Bounty created:", tx);

    // Fetch and verify bounty account
    const bountyAccount = await program.account.bounty.fetch(bountyPda);
    
    assert.equal(
      bountyAccount.creator.toString(),
      creator.publicKey.toString()
    );
    assert.equal(bountyAccount.rewardAmount.toString(), rewardAmount.toString());
    assert.equal(
      bountyAccount.harnessKey.toString(),
      harness.publicKey.toString()
    );
    assert.equal(bountyAccount.isVerified, false);
    assert.equal(
      bountyAccount.taker.toString(),
      PublicKey.default.toString()
    );

    // Verify vault has funds
    const vaultBalance = await provider.connection.getBalance(vaultPda);
    assert.equal(vaultBalance, rewardAmount.toNumber());
  });

  it("Submits data to bounty", async () => {
    // Simulate IPFS CID as 32-byte hash
    const dataHash = Array.from(Buffer.alloc(32, 1));

    const tx = await program.methods
      .submitData(dataHash)
      .accounts({
        bounty: bountyPda,
        taker: taker.publicKey,
      })
      .signers([taker])
      .rpc();

    console.log("Data submitted:", tx);

    // Verify submission
    const bountyAccount = await program.account.bounty.fetch(bountyPda);
    
    assert.equal(
      bountyAccount.taker.toString(),
      taker.publicKey.toString()
    );
    assert.deepEqual(
      Array.from(bountyAccount.dataHash),
      dataHash
    );
    assert.equal(bountyAccount.isVerified, false);
  });

  it("Verifies and releases payment", async () => {
    const takerBalanceBefore = await provider.connection.getBalance(
      taker.publicKey
    );

    const tx = await program.methods
      .verifyAndRelease()
      .accounts({
        bounty: bountyPda,
        harness: harness.publicKey,
        vault: vaultPda,
        taker: taker.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([harness])
      .rpc();

    console.log("Verified and released:", tx);

    // Verify bounty is marked as verified
    const bountyAccount = await program.account.bounty.fetch(bountyPda);
    assert.equal(bountyAccount.isVerified, true);

    // Verify taker received payment
    const takerBalanceAfter = await provider.connection.getBalance(
      taker.publicKey
    );
    assert.equal(
      takerBalanceAfter - takerBalanceBefore,
      rewardAmount.toNumber()
    );

    // Verify vault is empty
    const vaultBalance = await provider.connection.getBalance(vaultPda);
    assert.equal(vaultBalance, 0);
  });

  it("Fails when unauthorized harness tries to verify", async () => {
    const unauthorizedHarness = Keypair.generate();
    
    // Airdrop for transaction fees
    const airdrop = await provider.connection.requestAirdrop(
      unauthorizedHarness.publicKey,
      LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(airdrop);

    // Create new bounty for this test
    const newBountyId = "test-bounty-002";
    const [newBountyPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("bounty"),
        creator.publicKey.toBuffer(),
        Buffer.from(newBountyId),
      ],
      program.programId
    );

    const [newVaultPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), newBountyPda.toBuffer()],
      program.programId
    );

    await program.methods
      .makeBounty(newBountyId, rewardAmount, harness.publicKey)
      .accounts({
        bounty: newBountyPda,
        creator: creator.publicKey,
        vault: newVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // Submit data
    const dataHash = Array.from(Buffer.alloc(32, 2));
    await program.methods
      .submitData(dataHash)
      .accounts({
        bounty: newBountyPda,
        taker: taker.publicKey,
      })
      .signers([taker])
      .rpc();

    // Try to verify with unauthorized harness
    try {
      await program.methods
        .verifyAndRelease()
        .accounts({
          bounty: newBountyPda,
          harness: unauthorizedHarness.publicKey,
          vault: newVaultPda,
          taker: taker.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([unauthorizedHarness])
        .rpc();
      
      assert.fail("Should have failed with unauthorized harness");
    } catch (error) {
      assert.include(error.toString(), "UnauthorizedHarness");
    }
  });

  it("Fails when submitting data twice", async () => {
    const newBountyId = "test-bounty-003";
    const [newBountyPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("bounty"),
        creator.publicKey.toBuffer(),
        Buffer.from(newBountyId),
      ],
      program.programId
    );

    const [newVaultPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), newBountyPda.toBuffer()],
      program.programId
    );

    await program.methods
      .makeBounty(newBountyId, rewardAmount, harness.publicKey)
      .accounts({
        bounty: newBountyPda,
        creator: creator.publicKey,
        vault: newVaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // First submission
    const dataHash = Array.from(Buffer.alloc(32, 3));
    await program.methods
      .submitData(dataHash)
      .accounts({
        bounty: newBountyPda,
        taker: taker.publicKey,
      })
      .signers([taker])
      .rpc();

    // Try second submission
    try {
      await program.methods
        .submitData(dataHash)
        .accounts({
          bounty: newBountyPda,
          taker: taker.publicKey,
        })
        .signers([taker])
        .rpc();
      
      assert.fail("Should have failed with duplicate submission");
    } catch (error) {
      assert.include(error.toString(), "AlreadySubmitted");
    }
  });
});
