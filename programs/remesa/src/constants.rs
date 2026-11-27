use anchor_lang::prelude::*;

#[constant]
pub const REMESA_SEED: &[u8] = b"remesa";

#[constant]
pub const BOVEDA_SEED: &[u8] = b"boveda";

#[constant]
pub const COMERCIO_SEED: &[u8] = b"comercio";

#[constant]
pub const RECIBO_SEED: &[u8] = b"recibo";

/// Bolsillos en este orden: salud, escuela, comida, libre.
pub const NUM_BOLSILLOS: usize = 4;
pub const SALUD: u8 = 0;
pub const LIBRE: u8 = 3;

pub const MAX_NOMBRE: usize = 32;
