use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::{constants::*, state::*};

#[derive(Accounts)]
pub struct InitializeRemesa<'info> {
    #[account(mut)]
    pub hijo: Signer<'info>,
    /// CHECK: solo se guarda su dirección; es quien podrá pagar.
    pub beneficiario: UncheckedAccount<'info>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        init,
        payer = hijo,
        space = 8 + Remesa::INIT_SPACE,
        seeds = [REMESA_SEED, hijo.key().as_ref(), beneficiario.key().as_ref()],
        bump
    )]
    pub remesa: Account<'info, Remesa>,
    #[account(
        init,
        payer = hijo,
        seeds = [BOVEDA_SEED, remesa.key().as_ref()],
        bump,
        token::mint = mint,
        token::authority = remesa,
        token::token_program = token_program,
    )]
    pub boveda: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

/// `limites`: límite mensual por bolsillo (salud, escuela, comida, libre).
/// `emergencia`: reserva de la bóveda que solo se usa en salud.
pub fn handle_initialize_remesa(
    ctx: Context<InitializeRemesa>,
    limites: [u64; NUM_BOLSILLOS],
    emergencia: u64,
) -> Result<()> {
    let remesa = &mut ctx.accounts.remesa;
    remesa.hijo = ctx.accounts.hijo.key();
    remesa.beneficiario = ctx.accounts.beneficiario.key();
    remesa.mint = ctx.accounts.mint.key();
    remesa.emergencia = emergencia;
    for (b, limite) in remesa.bolsillos.iter_mut().zip(limites) {
        *b = Bolsillo { limite, gastado: 0 };
    }
    remesa.num_recibos = 0;
    remesa.bump = ctx.bumps.remesa;
    remesa.boveda_bump = ctx.bumps.boveda;
    Ok(())
}
