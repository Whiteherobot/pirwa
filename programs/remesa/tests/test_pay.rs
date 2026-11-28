mod common;

use {
    common::*,
    remesa::state::*,
    solana_keypair::Keypair,
    solana_signer::Signer,
    anchor_lang::{prelude::Pubkey, solana_program::{instruction::Instruction, system_program}, InstructionData, ToAccountMetas},
    remesa::COMERCIO_SEED,
};

#[test]
fn deposito_directo_a_la_remesa_cuenta_como_recarga() {
    // Pollar (o cualquier billetera) "le paga a la remesa": transfiere a su ATA, que es la bóveda.
    let mut e = escenario();
    let ix = anchor_spl::token::spl_token::instruction::transfer(
        &TOKEN_PROGRAM,
        &e.hijo_token,
        &ata(e.remesa, e.mint),
        &e.hijo.pubkey(),
        &[],
        20 * USDC,
    )
    .unwrap();
    enviar(&mut e.svm, ix, &[&e.hijo.insecure_clone()]).unwrap();
    assert_eq!(saldo(&e.svm, e.boveda), 400 * USDC);
    // Y se puede gastar como cualquier recarga.
    pago_en_coral(&mut e, 5_200_000);
    assert_eq!(saldo(&e.svm, e.boveda), 394_800_000);
}

#[test]
fn recarga_llega_a_la_boveda() {
    let e = escenario();
    assert_eq!(saldo(&e.svm, e.boveda), 380 * USDC);
    assert_eq!(saldo(&e.svm, e.hijo_token), 120 * USDC);
    let r: Remesa = leer(&e.svm, e.remesa);
    assert_eq!(r.emergencia, 100 * USDC);
    assert_eq!(r.bolsillos[2].limite, 100 * USDC);
}

#[test]
fn pago_ok_deja_recibo_por_repartir() {
    let mut e = escenario();
    let coral = e.coral.insecure_clone();
    let ct = e.coral_token;
    registrar_comercio(&mut e, &coral, "Coral Hipermercados", 2);

    let mama = e.mama.insecure_clone();
    let recibo = pagar(&mut e, &mama, coral.pubkey(), ct, 5_200_000).unwrap();

    assert_eq!(saldo(&e.svm, e.coral_token), 5_200_000);
    assert_eq!(saldo(&e.svm, e.boveda), 374_800_000);
    let r: Recibo = leer(&e.svm, recibo);
    assert_eq!(r.monto, 5_200_000);
    assert_eq!(r.comercio, coral.pubkey());
    assert!(r.estado == EstadoRecibo::PorRepartir);
    assert_eq!(leer::<Remesa>(&e.svm, e.remesa).num_recibos, 1);
}

#[test]
fn comercio_no_registrado_falla() {
    let mut e = escenario();
    let mama = e.mama.insecure_clone();
    let desconocido = Keypair::new();
    let token = crear_cuenta_token(&mut e.svm, e.mint, desconocido.pubkey(), 0);
    assert!(pagar(&mut e, &mama, desconocido.pubkey(), token, USDC).is_err());
    assert_eq!(saldo(&e.svm, e.boveda), 380 * USDC);
}

#[test]
fn no_se_puede_tocar_la_emergencia_al_pagar() {
    let mut e = escenario();
    let coral = e.coral.insecure_clone();
    let ct = e.coral_token;
    registrar_comercio(&mut e, &coral, "Coral Hipermercados", 2);
    let mama = e.mama.insecure_clone();
    // disponible = 380 - 100 de emergencia = 280
    let logs = pagar(&mut e, &mama, coral.pubkey(), ct, 281 * USDC).unwrap_err();
    assert!(logs.contains("SaldoInsuficiente"), "{logs}");
    assert!(pagar(&mut e, &mama, coral.pubkey(), ct, 280 * USDC).is_ok());
}

#[test]
fn solo_la_beneficiaria_puede_pagar() {
    let mut e = escenario();
    let coral = e.coral.insecure_clone();
    let ct = e.coral_token;
    registrar_comercio(&mut e, &coral, "Coral Hipermercados", 2);
    let intruso = Keypair::new();
    e.svm.airdrop(&intruso.pubkey(), 1_000_000_000).unwrap();
    assert!(pagar(&mut e, &intruso, coral.pubkey(), ct, USDC).is_err());
}

#[test]
fn categoria_invalida_falla() {
    let mut e = escenario();
    let tienda = Keypair::new();
    e.svm.airdrop(&tienda.pubkey(), 1_000_000_000).unwrap();
    let (comercio, _) = Pubkey::find_program_address(&[COMERCIO_SEED, tienda.pubkey().as_ref()], &remesa::id());
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::RegisterMerchant { nombre: "Tienda".into(), categoria: 9 }.data(),
        remesa::accounts::RegisterMerchant { wallet: tienda.pubkey(), comercio, system_program: system_program::ID }
            .to_account_metas(None),
    );
    assert!(enviar(&mut e.svm, ix, &[&tienda]).is_err());
}
