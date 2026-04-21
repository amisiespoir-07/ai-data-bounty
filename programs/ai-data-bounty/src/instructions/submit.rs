use anchor_lang::prelude::*;
use crate::state::Bounty;

#[derive(Accounts)]
pub struct SubmitData<'info> {
    #[account(
        mut,
        constraint = !bounty.is_verified @ ErrorCode::AlreadyVerified,
        constraint = bounty.taker == Pubkey::default() @ ErrorCode::AlreadySubmitted
    )]
    pub bounty: Account<'info, Bounty>,
    
    pub taker: Signer<'info>,
}

pub fn handler(ctx: Context<SubmitData>, data_hash: [u8; 32]) -> Result<()> {
    let bounty = &mut ctx.accounts.bounty;
    
    bounty.data_hash = data_hash;
    bounty.taker = ctx.accounts.taker.key();
    
    msg!("Data submitted by: {}", ctx.accounts.taker.key());
    Ok(())
}

#[error_code]
pub enum ErrorCode {
    #[msg("Bounty has already been verified")]
    AlreadyVerified,
    #[msg("Data has already been submitted")]
    AlreadySubmitted,
}
