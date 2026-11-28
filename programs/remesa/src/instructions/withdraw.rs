use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::{boveda::pagar_desde_boveda, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct Withdraw<'info> {
    pub hijo: Signer<'info>,
    #[account(has_one = hijo, has_one = mint)]
    pub remesa: Account<'info, Remesa>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = remesa,
        associated_token::token_program = token_program,
    )]
    pub boveda: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = mint, token::authority = hijo)]
    pub destino: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

/// El hijo recupera saldo que no se va a usar. La reserva de emergencia no se puede retirar.
pub fn handle_withdraw(ctx: Context<Withdraw>, monto: u64) -> Result<()> {
    require!(monto > 0, ErrorCode::MontoInvalido);
    let disponible = ctx.accounts.boveda.amount.saturating_sub(ctx.accounts.remesa.emergencia);
    require!(disponible >= monto, ErrorCode::SaldoInsuficiente);
    let a = &ctx.accounts;
    pagar_desde_boveda(&a.remesa, &a.boveda, &a.mint, &a.destino, &a.token_program, monto)
}
