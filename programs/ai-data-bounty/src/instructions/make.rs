use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};
use crate::state::Bounty;

#[derive(Accounts)]
#[instruction(bounty_id: String)]
pub struct MakeBounty<'info> {
    #[account(
        init,
        payer = creator,
        space = Bounty::LEN,
        seeds = [b"bounty", creator.key().as_ref(), bounty_id.as_bytes()],
        bump
    )]
    pub bounty: Account<'info, Bounty>,
    
    #[account(mut)]
    pub creator: Signer<'info>,
    
    /// The vault that holds the reward funds
    #[account(
        mut,
        seeds = [b"vault", bounty.key().as_ref()],
        bump
    )]
    pub vault: SystemAccount<'info>,
    
    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<MakeBounty>,
    _bounty_id: String,
    reward_amount: u64,
    harness_key: Pubkey,
) -> Result<()> {
    let bounty = &mut ctx.accounts.bounty;
    
    bounty.creator = ctx.accounts.creator.key();
    bounty.reward_amount = reward_amount;
    bounty.harness_key = harness_key;
    bounty.data_hash = [0u8; 32];
    bounty.taker = Pubkey::default();
    bounty.is_verified = false;
    bounty.bump = ctx.bumps.bounty;
    
    // Transfer reward amount to vault
    transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.creator.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        ),
        reward_amount,
    )?;
    
    msg!("Bounty created with reward: {} lamports", reward_amount);
    Ok(())
}
