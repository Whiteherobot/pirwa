use anchor_lang::prelude::*;
use anchor_spl::token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::{error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct Fund<'info> {
    pub hijo: Signer<'info>,
    #[account(has_one = hijo, has_one = mint)]
    pub remesa: Account<'info, Remesa>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(mut, token::mint = mint, token::authority = hijo)]
    pub origen: InterfaceAccount<'info, TokenAccount>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = remesa,
        associated_token::token_program = token_program,
    )]
    pub boveda: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

/// El hijo recarga USDC en la bóveda.
pub fn handle_fund(ctx: Context<Fund>, monto: u64) -> Result<()> {
    require!(monto > 0, ErrorCode::MontoInvalido);
    let cuentas = TransferChecked {
        from: ctx.accounts.origen.to_account_info(),
        mint: ctx.accounts.mint.to_account_info(),
        to: ctx.accounts.boveda.to_account_info(),
        authority: ctx.accounts.hijo.to_account_info(),
    };
    transfer_checked(
        CpiContext::new(ctx.accounts.token_program.key(), cuentas),
        monto,
        ctx.accounts.mint.decimals,
    )
}
