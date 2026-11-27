use anchor_lang::prelude::*;

use crate::constants::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default, InitSpace)]
pub struct Bolsillo {
    pub limite: u64,
    pub gastado: u64,
}

/// Una remesa une a quien envía (hijo) con quien gasta (beneficiario).
/// El saldo vive en la bóveda (cuenta de token controlada por esta PDA).
#[account]
#[derive(InitSpace)]
pub struct Remesa {
    pub hijo: Pubkey,
    pub beneficiario: Pubkey,
    pub mint: Pubkey,
    /// Parte de la bóveda reservada para emergencias de salud.
    pub emergencia: u64,
    pub bolsillos: [Bolsillo; NUM_BOLSILLOS],
    pub num_recibos: u64,
    pub bump: u8,
    pub boveda_bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Comercio {
    /// Wallet que recibe los pagos.
    pub wallet: Pubkey,
    #[max_len(MAX_NOMBRE)]
    pub nombre: String,
    /// Bolsillo sugerido al repartir (0 salud, 1 escuela, 2 comida, 3 libre).
    pub categoria: u8,
    pub registrado: bool,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum EstadoRecibo {
    PorRepartir,
    Repartido,
}

#[account]
#[derive(InitSpace)]
pub struct Recibo {
    pub remesa: Pubkey,
    pub id: u64,
    /// Wallet del comercio que cobró.
    pub comercio: Pubkey,
    pub monto: u64,
    pub fecha: i64,
    pub estado: EstadoRecibo,
    pub emergencia: bool,
    pub splits: [u64; NUM_BOLSILLOS],
    pub factura_hash: [u8; 32],
    pub bump: u8,
}
