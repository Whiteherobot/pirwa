use anchor_lang::prelude::*;
use anchor_spl::token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::{constants::*, state::Remesa};

/// Saca `monto` de la bóveda hacia `destino`, firmando con la PDA de la remesa.
pub fn pagar_desde_boveda<'info>(
    remesa: &Account<'info, Remesa>,
    boveda: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    destino: &InterfaceAccount<'info, TokenAccount>,
    token_program: &Interface<'info, TokenInterface>,
    monto: u64,
) -> Result<()> {
    let hijo = remesa.hijo;
    let beneficiario = remesa.beneficiario;
    let semillas: &[&[u8]] = &[REMESA_SEED, hijo.as_ref(), beneficiario.as_ref(), &[remesa.bump]];
    let cuentas = TransferChecked {
        from: boveda.to_account_info(),
        mint: mint.to_account_info(),
        to: destino.to_account_info(),
        authority: remesa.to_account_info(),
    };
    transfer_checked(
        CpiContext::new_with_signer(token_program.key(), cuentas, &[semillas]),
        monto,
        mint.decimals,
    )
}
