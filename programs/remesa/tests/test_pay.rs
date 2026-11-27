use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    remesa::{state::*, BOVEDA_SEED, COMERCIO_SEED, RECIBO_SEED, REMESA_SEED},
    solana_account::Account,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

const USDC: u64 = 1_000_000;
const TOKEN_PROGRAM: Pubkey = anchor_spl::token::ID;

struct Escenario {
    svm: LiteSVM,
    hijo: Keypair,
    mama: Keypair,
    coral: Keypair,
    mint: Pubkey,
    hijo_token: Pubkey,
    coral_token: Pubkey,
    remesa: Pubkey,
    boveda: Pubkey,
}

// --- cuentas SPL armadas a mano (layout del programa de tokens) ---

fn coption_pubkey(dato: Option<Pubkey>) -> Vec<u8> {
    let mut v = Vec::with_capacity(36);
    match dato {
        Some(k) => {
            v.extend_from_slice(&1u32.to_le_bytes());
            v.extend_from_slice(k.as_ref());
        }
        None => v.extend_from_slice(&[0u8; 36]),
    }
    v
}

fn crear_mint(svm: &mut LiteSVM, autoridad: Pubkey) -> Pubkey {
    let mint = Pubkey::new_unique();
    let mut data = coption_pubkey(Some(autoridad));
    data.extend_from_slice(&0u64.to_le_bytes()); // supply
    data.push(6); // decimales, como USDC
    data.push(1); // inicializada
    data.extend(coption_pubkey(None)); // freeze authority
    guardar(svm, mint, data);
    mint
}

fn crear_cuenta_token(svm: &mut LiteSVM, mint: Pubkey, dueno: Pubkey, monto: u64) -> Pubkey {
    let cuenta = Pubkey::new_unique();
    let mut data = Vec::with_capacity(165);
    data.extend_from_slice(mint.as_ref());
    data.extend_from_slice(dueno.as_ref());
    data.extend_from_slice(&monto.to_le_bytes());
    data.extend(coption_pubkey(None)); // delegate
    data.push(1); // estado: inicializada
    data.extend_from_slice(&[0u8; 12]); // is_native: None
    data.extend_from_slice(&0u64.to_le_bytes()); // delegated_amount
    data.extend(coption_pubkey(None)); // close authority
    guardar(svm, cuenta, data);
    cuenta
}

fn guardar(svm: &mut LiteSVM, clave: Pubkey, data: Vec<u8>) {
    let lamports = svm.minimum_balance_for_rent_exemption(data.len());
    svm.set_account(clave, Account { lamports, data, owner: TOKEN_PROGRAM, executable: false, rent_epoch: 0 })
        .unwrap();
}

fn saldo(svm: &LiteSVM, cuenta: Pubkey) -> u64 {
    let data = svm.get_account(&cuenta).unwrap().data;
    u64::from_le_bytes(data[64..72].try_into().unwrap())
}

fn leer<T: AccountDeserialize>(svm: &LiteSVM, clave: Pubkey) -> T {
    let data = svm.get_account(&clave).unwrap().data;
    T::try_deserialize(&mut data.as_slice()).unwrap()
}

fn enviar(svm: &mut LiteSVM, ix: Instruction, firmantes: &[&Keypair]) -> Result<(), String> {
    let pagador = firmantes[0].pubkey();
    let msg = Message::new_with_blockhash(&[ix], Some(&pagador), &svm.latest_blockhash());
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), firmantes).unwrap();
    svm.send_transaction(tx).map(|_| ()).map_err(|e| e.meta.logs.join("\n"))
}

// --- instrucciones ---

fn registrar_comercio(e: &mut Escenario, wallet: &Keypair, nombre: &str, categoria: u8) -> Pubkey {
    let (comercio, _) = Pubkey::find_program_address(&[COMERCIO_SEED, wallet.pubkey().as_ref()], &remesa::id());
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::RegisterMerchant { nombre: nombre.into(), categoria }.data(),
        remesa::accounts::RegisterMerchant { wallet: wallet.pubkey(), comercio, system_program: system_program::ID }
            .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[wallet]).unwrap();
    comercio
}

fn pagar(e: &mut Escenario, firmante: &Keypair, comercio_wallet: Pubkey, comercio_token: Pubkey, monto: u64) -> Result<Pubkey, String> {
    let (comercio, _) = Pubkey::find_program_address(&[COMERCIO_SEED, comercio_wallet.as_ref()], &remesa::id());
    let n = leer::<Remesa>(&e.svm, e.remesa).num_recibos;
    let (recibo, _) = Pubkey::find_program_address(&[RECIBO_SEED, e.remesa.as_ref(), &n.to_le_bytes()], &remesa::id());
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::Pay { monto }.data(),
        remesa::accounts::Pay {
            beneficiario: firmante.pubkey(),
            pagador: firmante.pubkey(),
            remesa: e.remesa,
            mint: e.mint,
            boveda: e.boveda,
            comercio,
            comercio_token,
            recibo,
            token_program: TOKEN_PROGRAM,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[firmante]).map(|_| recibo)
}

/// Remesa del diseño: bolsillos 60/80/100/40, emergencia 100, recarga 380.
fn escenario() -> Escenario {
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/remesa.so"));
    svm.add_program(remesa::id(), bytes).unwrap();

    let (hijo, mama, coral) = (Keypair::new(), Keypair::new(), Keypair::new());
    for k in [&hijo, &mama, &coral] {
        svm.airdrop(&k.pubkey(), 1_000_000_000).unwrap();
    }
    let mint = crear_mint(&mut svm, Pubkey::new_unique());
    let hijo_token = crear_cuenta_token(&mut svm, mint, hijo.pubkey(), 500 * USDC);
    let coral_token = crear_cuenta_token(&mut svm, mint, coral.pubkey(), 0);

    let (remesa, _) = Pubkey::find_program_address(
        &[REMESA_SEED, hijo.pubkey().as_ref(), mama.pubkey().as_ref()],
        &remesa::id(),
    );
    let (boveda, _) = Pubkey::find_program_address(&[BOVEDA_SEED, remesa.as_ref()], &remesa::id());
    let mut e = Escenario { svm, hijo, mama, coral, mint, hijo_token, coral_token, remesa, boveda };

    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::InitializeRemesa {
            limites: [60 * USDC, 80 * USDC, 100 * USDC, 40 * USDC],
            emergencia: 100 * USDC,
        }
        .data(),
        remesa::accounts::InitializeRemesa {
            hijo: e.hijo.pubkey(),
            beneficiario: e.mama.pubkey(),
            mint,
            remesa,
            boveda,
            token_program: TOKEN_PROGRAM,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[&e.hijo.insecure_clone()]).unwrap();

    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::Fund { monto: 380 * USDC }.data(),
        remesa::accounts::Fund {
            hijo: e.hijo.pubkey(),
            remesa,
            mint,
            origen: hijo_token,
            boveda,
            token_program: TOKEN_PROGRAM,
        }
        .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[&e.hijo.insecure_clone()]).unwrap();
    e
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
