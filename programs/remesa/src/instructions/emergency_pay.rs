use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, instructions::pay::Pay};

/// Emergencia de salud a cualquier hora: paga desde la reserva, sin pasar por los bolsillos.
/// Solo en comercios de salud. El recibo queda marcado como emergencia y ya repartido a salud,
/// así el hijo lo ve como aviso. No necesita su aprobación.
pub fn handle_emergency_pay(ctx: Context<Pay>, monto: u64) -> Result<()> {
    require!(monto > 0, ErrorCode::MontoInvalido);
    require!(ctx.accounts.comercio.registrado, ErrorCode::ComercioNoRegistrado);
    require!(ctx.accounts.comercio.categoria == SALUD, ErrorCode::EmergenciaSoloSalud);
    require!(ctx.accounts.remesa.emergencia >= monto, ErrorCode::SaldoInsuficiente);
    require!(ctx.accounts.boveda.amount >= monto, ErrorCode::SaldoInsuficiente);

    ctx.accounts.transferir(monto)?;
    ctx.accounts.remesa.emergencia -= monto;
    ctx.accounts.emitir_recibo(ctx.bumps.recibo, monto, true)
}
