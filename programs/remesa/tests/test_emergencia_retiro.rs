mod common;

use {common::*, remesa::state::*, solana_signer::Signer};

// Escenario: bóveda 380, emergencia 100, disponible para pagar 280.

#[test]
fn emergencia_en_farmacia_usa_la_reserva() {
    let mut e = escenario();
    let (f, token) = farmacia(&mut e);
    let recibo = pagar_emergencia(&mut e, f.pubkey(), token, 30 * USDC).unwrap();

    assert_eq!(saldo(&e.svm, token), 30 * USDC);
    assert_eq!(saldo(&e.svm, e.boveda), 350 * USDC);
    let rem: Remesa = leer(&e.svm, e.remesa);
    assert_eq!(rem.emergencia, 70 * USDC);
    assert_eq!(rem.bolsillos[0].gastado, 0, "la emergencia no descuenta del límite de salud");

    let r: Recibo = leer(&e.svm, recibo);
    assert!(r.emergencia);
    assert!(r.estado == EstadoRecibo::Repartido);
    assert_eq!(r.splits, [30 * USDC, 0, 0, 0]);
}

#[test]
fn emergencia_solo_en_salud() {
    let mut e = escenario();
    let coral = e.coral.insecure_clone();
    registrar_comercio(&mut e, &coral, "Coral Hipermercados", 2);
    let ct = e.coral_token;
    let logs = pagar_emergencia(&mut e, coral.pubkey(), ct, 10 * USDC).unwrap_err();
    assert!(logs.contains("EmergenciaSoloSalud"), "{logs}");
}

#[test]
fn emergencia_no_pasa_de_la_reserva() {
    let mut e = escenario();
    let (f, token) = farmacia(&mut e);
    let logs = pagar_emergencia(&mut e, f.pubkey(), token, 101 * USDC).unwrap_err();
    assert!(logs.contains("SaldoInsuficiente"), "{logs}");
}

#[test]
fn el_hijo_retira_lo_disponible() {
    let mut e = escenario();
    let hijo = e.hijo.insecure_clone();
    let destino = e.hijo_token;
    retirar(&mut e, &hijo, destino, 50 * USDC).unwrap();
    assert_eq!(saldo(&e.svm, e.boveda), 330 * USDC);
    assert_eq!(saldo(&e.svm, e.hijo_token), 170 * USDC);
}

#[test]
fn la_reserva_de_emergencia_no_se_retira() {
    let mut e = escenario();
    let hijo = e.hijo.insecure_clone();
    let destino = e.hijo_token;
    let logs = retirar(&mut e, &hijo, destino, 281 * USDC).unwrap_err();
    assert!(logs.contains("SaldoInsuficiente"), "{logs}");
}

#[test]
fn solo_el_hijo_retira() {
    let mut e = escenario();
    let mama = e.mama.insecure_clone();
    let destino = crear_cuenta_token(&mut e.svm, e.mint, mama.pubkey(), 0);
    assert!(retirar(&mut e, &mama, destino, USDC).is_err());
}
