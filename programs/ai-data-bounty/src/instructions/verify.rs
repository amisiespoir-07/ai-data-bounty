use anchor_lang::prelude::*;
use crate::state::Bounty;

#[derive(Accounts)]
pub struct VerifyAndRelease<'info> {
    #[account(
        mut,
        constraint = bounty.harness_key == harness.key() @ ErrorCode::UnauthorizedHarness,
        constraint = !bounty.is_verified @ ErrorCode::AlreadyVerified,
        constraint = bounty.taker != Pubkey::default() @ ErrorCode::NoSubmission
    )]
    pub bounty: Account<'info, Bounty>,
    
    /// The harness (AI verifier) that authorizes payment
    pub harness: Signer<'info>,
    
    /// The vault holding the reward
    #[account(
        mut,
        seeds = [b"vault", bounty.key().as_ref()],
        bump
    )]
    pub vault: SystemAccount<'info>,
    
    /// The taker receiving the reward
    #[account(
        mut,
        constraint = taker.key() == bounty.taker @ ErrorCode::InvalidTaker
    )]
    pub taker: SystemAccount<'info>,
    
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<VerifyAndRelease>) -> Result<()> {
    let bounty = &mut ctx.accounts.bounty;
    let vault = &ctx.accounts.vault;
    let taker = &ctx.accounts.taker;
    
    // Mark as verified
    bounty.is_verified = true;
    
    // Transfer funds from vault to taker
    let bounty_key = bounty.key();
    let seeds = &[
        b"vault",
        bounty_key.as_ref(),
        &[ctx.bumps.vault],
    ];
    let signer_seeds = &[&seeds[..]];
    
    anchor_lang::system_program::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: vault.to_account_info(),
                to: taker.to_account_info(),
            },
            signer_seeds,
        ),
        bounty.reward_amount,
    )?;
    
    msg!("Bounty verified! Paid {} lamports to {}", bounty.reward_amount, taker.key());
    Ok(())
}

#[error_code]
pub enum ErrorCode {
    #[msg("Only the authorized harness can verify")]
    UnauthorizedHarness,
    #[msg("Bounty has already been verified")]
    AlreadyVerified,
    #[msg("No data has been submitted yet")]
    NoSubmission,
    #[msg("Invalid taker account")]
    InvalidTaker,
}
