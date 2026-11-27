mod common;

use {
    common::*,
    remesa::state::*,
    solana_keypair::Keypair,
};

// Bolsillos: 0 salud (60), 1 escuela (80), 2 comida (100), 3 libre (40)

#[test]
fn reparto_del_coral() {
    let mut e = escenario();
    let recibo = pago_en_coral(&mut e, 5_200_000);
    let mama = e.mama.insecure_clone();
    repartir(&mut e, &mama, recibo, [1_200_000, 2_500_000, 1_500_000, 0]).unwrap();

    let r: Recibo = leer(&e.svm, recibo);
    assert!(r.estado == EstadoRecibo::Repartido);
    assert_eq!(r.splits, [1_200_000, 2_500_000, 1_500_000, 0]);
    assert_eq!(r.factura_hash, [7u8; 32]);
    let rem: Remesa = leer(&e.svm, e.remesa);
    assert_eq!(rem.bolsillos[0].gastado, 1_200_000);
    assert_eq!(rem.bolsillos[1].gastado, 2_500_000);
    assert_eq!(rem.bolsillos[2].gastado, 1_500_000);
}

#[test]
fn exceso_de_un_bolsillo_va_a_libre() {
    let mut e = escenario();
    let recibo = pago_en_coral(&mut e, 70 * USDC);
    let mama = e.mama.insecure_clone();
    // todo a salud, pero salud solo tiene 60
    repartir(&mut e, &mama, recibo, [70 * USDC, 0, 0, 0]).unwrap();

    let r: Recibo = leer(&e.svm, recibo);
    assert_eq!(r.splits, [60 * USDC, 0, 0, 10 * USDC]);
    let rem: Remesa = leer(&e.svm, e.remesa);
    assert_eq!(rem.bolsillos[0].gastado, 60 * USDC);
    assert_eq!(rem.bolsillos[3].gastado, 10 * USDC);
}

#[test]
fn suma_que_no_cuadra_falla() {
    let mut e = escenario();
    let recibo = pago_en_coral(&mut e, 5_200_000);
    let mama = e.mama.insecure_clone();
    let logs = repartir(&mut e, &mama, recibo, [5 * USDC, 0, 0, 0]).unwrap_err();
    assert!(logs.contains("SumaNoCuadra"), "{logs}");
}

#[test]
fn no_se_reparte_dos_veces() {
    let mut e = escenario();
    let recibo = pago_en_coral(&mut e, 5_200_000);
    let mama = e.mama.insecure_clone();
    repartir(&mut e, &mama, recibo, [0, 0, 5_200_000, 0]).unwrap();
    e.svm.expire_blockhash();
    let logs = repartir(&mut e, &mama, recibo, [0, 0, 5_200_000, 0]).unwrap_err();
    assert!(logs.contains("ReciboYaRepartido"), "{logs}");
}

#[test]
fn solo_la_beneficiaria_reparte() {
    let mut e = escenario();
    let recibo = pago_en_coral(&mut e, 5_200_000);
    let hijo = e.hijo.insecure_clone();
    assert!(repartir(&mut e, &hijo, recibo, [0, 0, 5_200_000, 0]).is_err());
}

#[test]
fn el_hijo_cambia_un_limite() {
    let mut e = escenario();
    let hijo = e.hijo.insecure_clone();
    cambiar_limite(&mut e, &hijo, 2, 150 * USDC).unwrap();
    assert_eq!(leer::<Remesa>(&e.svm, e.remesa).bolsillos[2].limite, 150 * USDC);
}

#[test]
fn solo_el_hijo_cambia_limites() {
    let mut e = escenario();
    let mama = e.mama.insecure_clone();
    assert!(cambiar_limite(&mut e, &mama, 2, 999 * USDC).is_err());
    let intruso = Keypair::new();
    e.svm.airdrop(&solana_signer::Signer::pubkey(&intruso), 1_000_000_000).unwrap();
    assert!(cambiar_limite(&mut e, &intruso, 2, 999 * USDC).is_err());
}
