use anchor_lang::prelude::*;

#[account]
pub struct Bounty {
    pub creator: Pubkey,           // The "Maker" who creates the bounty
    pub reward_amount: u64,        // Amount in lamports
    pub harness_key: Pubkey,       // The "Verifier" (Authorized AI/Expert)
    pub data_hash: [u8; 32],       // IPFS CID as bytes
    pub taker: Pubkey,             // The user who submitted data
    pub is_verified: bool,         // Has the harness verified this?
    pub bump: u8,                  // PDA bump seed
}

impl Bounty {
    pub const LEN: usize = 8 + // discriminator
        32 + // creator
        8 +  // reward_amount
        32 + // harness_key
        32 + // data_hash
        32 + // taker
        1 +  // is_verified
        1;   // bump
}
