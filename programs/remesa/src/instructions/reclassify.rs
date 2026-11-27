use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct Reclassify<'info> {
    pub beneficiario: Signer<'info>,
    #[account(mut, has_one = beneficiario)]
    pub remesa: Account<'info, Remesa>,
    #[account(
        mut,
        seeds = [RECIBO_SEED, remesa.key().as_ref(), &recibo.id.to_le_bytes()],
        bump = recibo.bump,
        has_one = remesa,
    )]
    pub recibo: Account<'info, Recibo>,
}

/// En casa, la mamá reparte un pago en bolsillos (salud, escuela, comida, libre).
/// La suma tiene que ser exacta. Lo que no cabe en el límite de un bolsillo se pasa a Libre,
/// y queda registrado en el recibo para que el hijo lo vea.
pub fn handle_reclassify(
    ctx: Context<Reclassify>,
    splits: [u64; NUM_BOLSILLOS],
    factura_hash: [u8; 32],
) -> Result<()> {
    let recibo = &mut ctx.accounts.recibo;
    require!(recibo.estado == EstadoRecibo::PorRepartir, ErrorCode::ReciboYaRepartido);

    let mut suma: u64 = 0;
    for parte in splits {
        suma = suma.checked_add(parte).ok_or(ErrorCode::Desbordamiento)?;
    }
    require!(suma == recibo.monto, ErrorCode::SumaNoCuadra);

    let bolsillos = &mut ctx.accounts.remesa.bolsillos;
    let mut finales = [0u64; NUM_BOLSILLOS];
    let mut exceso: u64 = 0;
    for (i, parte) in splits.into_iter().enumerate() {
        if i == LIBRE as usize {
            finales[i] = parte;
            continue;
        }
        let queda = bolsillos[i].limite.saturating_sub(bolsillos[i].gastado);
        let cabe = parte.min(queda);
        finales[i] = cabe;
        exceso += parte - cabe;
    }
    finales[LIBRE as usize] = finales[LIBRE as usize].checked_add(exceso).ok_or(ErrorCode::Desbordamiento)?;

    for (b, monto) in bolsillos.iter_mut().zip(finales) {
        b.gastado = b.gastado.checked_add(monto).ok_or(ErrorCode::Desbordamiento)?;
    }

    recibo.splits = finales;
    recibo.factura_hash = factura_hash;
    recibo.estado = EstadoRecibo::Repartido;
    Ok(())
}
