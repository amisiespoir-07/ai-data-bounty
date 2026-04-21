use anchor_lang::prelude::*;

declare_id!("G1t1JfGR8P1izstt5NcWJ3h8Zzsan4Yrd5bR4LQKtihK");

pub mod state;
pub mod instructions;

use instructions::*;

#[program]
pub mod ai_data_bounty {
    use super::*;

    /// Creator initializes a bounty with reward funds
    pub fn make_bounty(
        ctx: Context<MakeBounty>,
        bounty_id: String,
        reward_amount: u64,
        harness_key: Pubkey,
    ) -> Result<()> {
        instructions::make::handler(ctx, bounty_id, reward_amount, harness_key)
    }

    /// User submits data hash (IPFS CID)
    pub fn submit_data(ctx: Context<SubmitData>, data_hash: [u8; 32]) -> Result<()> {
        instructions::submit::handler(ctx, data_hash)
    }

    /// Harness verifies and releases payment to taker
    pub fn verify_and_release(ctx: Context<VerifyAndRelease>) -> Result<()> {
        instructions::verify::handler(ctx)
    }
}
