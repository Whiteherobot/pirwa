use anchor_lang::prelude::*;
use anchor_spl::token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct Pay<'info> {
    pub beneficiario: Signer<'info>,
    /// Paga el arriendo del recibo. Puede ser la misma mamá o quien patrocine las comisiones.
    #[account(mut)]
    pub pagador: Signer<'info>,
    #[account(mut, has_one = beneficiario, has_one = mint)]
    pub remesa: Account<'info, Remesa>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(mut, seeds = [BOVEDA_SEED, remesa.key().as_ref()], bump = remesa.boveda_bump)]
    pub boveda: InterfaceAccount<'info, TokenAccount>,
    #[account(seeds = [COMERCIO_SEED, comercio.wallet.as_ref()], bump = comercio.bump)]
    pub comercio: Account<'info, Comercio>,
    #[account(mut, token::mint = mint, token::authority = comercio.wallet)]
    pub comercio_token: InterfaceAccount<'info, TokenAccount>,
    #[account(
        init,
        payer = pagador,
        space = 8 + Recibo::INIT_SPACE,
        seeds = [RECIBO_SEED, remesa.key().as_ref(), &remesa.num_recibos.to_le_bytes()],
        bump
    )]
    pub recibo: Account<'info, Recibo>,
    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

/// Pago en caja: solo revisa que el comercio esté registrado y que alcance el saldo
/// disponible (total menos emergencia). El recibo queda por repartir.
pub fn handle_pay(ctx: Context<Pay>, monto: u64) -> Result<()> {
    require!(monto > 0, ErrorCode::MontoInvalido);
    require!(ctx.accounts.comercio.registrado, ErrorCode::ComercioNoRegistrado);

    let remesa = &ctx.accounts.remesa;
    let disponible = ctx.accounts.boveda.amount.saturating_sub(remesa.emergencia);
    require!(disponible >= monto, ErrorCode::SaldoInsuficiente);

    let hijo = remesa.hijo;
    let beneficiario = remesa.beneficiario;
    let semillas: &[&[u8]] = &[REMESA_SEED, hijo.as_ref(), beneficiario.as_ref(), &[remesa.bump]];
    let cuentas = TransferChecked {
        from: ctx.accounts.boveda.to_account_info(),
        mint: ctx.accounts.mint.to_account_info(),
        to: ctx.accounts.comercio_token.to_account_info(),
        authority: ctx.accounts.remesa.to_account_info(),
    };
    transfer_checked(
        CpiContext::new_with_signer(ctx.accounts.token_program.key(), cuentas, &[semillas]),
        monto,
        ctx.accounts.mint.decimals,
    )?;

    let id = ctx.accounts.remesa.num_recibos;
    let recibo = &mut ctx.accounts.recibo;
    recibo.remesa = ctx.accounts.remesa.key();
    recibo.id = id;
    recibo.comercio = ctx.accounts.comercio.wallet;
    recibo.monto = monto;
    recibo.fecha = Clock::get()?.unix_timestamp;
    recibo.estado = EstadoRecibo::PorRepartir;
    recibo.emergencia = false;
    recibo.splits = [0; NUM_BOLSILLOS];
    recibo.factura_hash = [0; 32];
    recibo.bump = ctx.bumps.recibo;

    let remesa = &mut ctx.accounts.remesa;
    remesa.num_recibos = remesa.num_recibos.checked_add(1).ok_or(ErrorCode::Desbordamiento)?;
    Ok(())
}
