use anchor_lang::prelude::*;

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct RegisterMerchant<'info> {
    #[account(mut)]
    pub wallet: Signer<'info>,
    #[account(
        init,
        payer = wallet,
        space = 8 + Comercio::INIT_SPACE,
        seeds = [COMERCIO_SEED, wallet.key().as_ref()],
        bump
    )]
    pub comercio: Account<'info, Comercio>,
    pub system_program: Program<'info, System>,
}

/// El comercio se registra con su wallet. Para la hackathon el registro es abierto;
/// en producción lo aprobaría quien opere la red de comercios.
pub fn handle_register_merchant(ctx: Context<RegisterMerchant>, nombre: String, categoria: u8) -> Result<()> {
    require!(nombre.len() <= MAX_NOMBRE, ErrorCode::NombreMuyLargo);
    require!((categoria as usize) < NUM_BOLSILLOS, ErrorCode::CategoriaInvalida);
    let comercio = &mut ctx.accounts.comercio;
    comercio.wallet = ctx.accounts.wallet.key();
    comercio.nombre = nombre;
    comercio.categoria = categoria;
    comercio.registrado = true;
    comercio.bump = ctx.bumps.comercio;
    Ok(())
}
