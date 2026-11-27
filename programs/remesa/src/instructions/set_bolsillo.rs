use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct SetBolsillo<'info> {
    pub hijo: Signer<'info>,
    #[account(mut, has_one = hijo)]
    pub remesa: Account<'info, Remesa>,
}

/// El hijo cambia el límite mensual de un bolsillo. No toca lo ya gastado.
pub fn handle_set_bolsillo(ctx: Context<SetBolsillo>, categoria: u8, limite: u64) -> Result<()> {
    require!((categoria as usize) < NUM_BOLSILLOS, ErrorCode::CategoriaInvalida);
    ctx.accounts.remesa.bolsillos[categoria as usize].limite = limite;
    Ok(())
}
