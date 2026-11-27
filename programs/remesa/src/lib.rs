pub mod boveda;
pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL");

#[program]
pub mod remesa {
    use super::*;

    pub fn initialize_remesa(
        ctx: Context<InitializeRemesa>,
        limites: [u64; NUM_BOLSILLOS],
        emergencia: u64,
    ) -> Result<()> {
        instructions::initialize_remesa::handle_initialize_remesa(ctx, limites, emergencia)
    }

    pub fn fund(ctx: Context<Fund>, monto: u64) -> Result<()> {
        instructions::fund::handle_fund(ctx, monto)
    }

    pub fn register_merchant(ctx: Context<RegisterMerchant>, nombre: String, categoria: u8) -> Result<()> {
        instructions::register_merchant::handle_register_merchant(ctx, nombre, categoria)
    }

    pub fn pay(ctx: Context<Pay>, monto: u64) -> Result<()> {
        instructions::pay::handle_pay(ctx, monto)
    }

    pub fn set_bolsillo(ctx: Context<SetBolsillo>, categoria: u8, limite: u64) -> Result<()> {
        instructions::set_bolsillo::handle_set_bolsillo(ctx, categoria, limite)
    }

    pub fn reclassify(
        ctx: Context<Reclassify>,
        splits: [u64; NUM_BOLSILLOS],
        factura_hash: [u8; 32],
    ) -> Result<()> {
        instructions::reclassify::handle_reclassify(ctx, splits, factura_hash)
    }

    pub fn emergency_pay(ctx: Context<Pay>, monto: u64) -> Result<()> {
        instructions::emergency_pay::handle_emergency_pay(ctx, monto)
    }

    pub fn withdraw(ctx: Context<Withdraw>, monto: u64) -> Result<()> {
        instructions::withdraw::handle_withdraw(ctx, monto)
    }
}
