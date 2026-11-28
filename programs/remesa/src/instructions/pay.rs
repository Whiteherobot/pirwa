use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::{boveda::pagar_desde_boveda, constants::*, error::ErrorCode, state::*};

/// Cuentas de un pago en caja. Las usan `pay` y `emergency_pay`.
#[derive(Accounts)]
pub struct Pay<'info> {
    pub beneficiario: Signer<'info>,
    /// Paga el arriendo del recibo. Puede ser la misma mamá o quien patrocine las comisiones.
    #[account(mut)]
    pub pagador: Signer<'info>,
    #[account(mut, has_one = beneficiario, has_one = mint)]
    pub remesa: Account<'info, Remesa>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = remesa,
        associated_token::token_program = token_program,
    )]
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

impl<'info> Pay<'info> {
    pub fn transferir(&self, monto: u64) -> Result<()> {
        pagar_desde_boveda(&self.remesa, &self.boveda, &self.mint, &self.comercio_token, &self.token_program, monto)
    }

    /// Llena el recibo y avanza el contador de la remesa.
    pub fn emitir_recibo(&mut self, bump: u8, monto: u64, emergencia: bool) -> Result<()> {
        let recibo = &mut self.recibo;
        recibo.remesa = self.remesa.key();
        recibo.id = self.remesa.num_recibos;
        recibo.comercio = self.comercio.wallet;
        recibo.monto = monto;
        recibo.fecha = Clock::get()?.unix_timestamp;
        recibo.emergencia = emergencia;
        recibo.factura_hash = [0; 32];
        recibo.bump = bump;
        if emergencia {
            // La emergencia ya sabe a qué bolsillo va: salud. No descuenta del límite mensual.
            recibo.splits = [0; NUM_BOLSILLOS];
            recibo.splits[SALUD as usize] = monto;
            recibo.estado = EstadoRecibo::Repartido;
        } else {
            recibo.splits = [0; NUM_BOLSILLOS];
            recibo.estado = EstadoRecibo::PorRepartir;
        }
        self.remesa.num_recibos = self.remesa.num_recibos.checked_add(1).ok_or(ErrorCode::Desbordamiento)?;
        Ok(())
    }
}

/// Pago en caja: solo revisa que el comercio esté registrado y que alcance el saldo
/// disponible (total menos emergencia). El recibo queda por repartir.
pub fn handle_pay(ctx: Context<Pay>, monto: u64) -> Result<()> {
    require!(monto > 0, ErrorCode::MontoInvalido);
    require!(ctx.accounts.comercio.registrado, ErrorCode::ComercioNoRegistrado);

    let disponible = ctx.accounts.boveda.amount.saturating_sub(ctx.accounts.remesa.emergencia);
    require!(disponible >= monto, ErrorCode::SaldoInsuficiente);

    ctx.accounts.transferir(monto)?;
    ctx.accounts.emitir_recibo(ctx.bumps.recibo, monto, false)
}
