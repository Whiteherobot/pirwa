#![allow(dead_code)]
use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    remesa::{state::*, COMERCIO_SEED, RECIBO_SEED, REMESA_SEED},
    solana_account::Account,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

pub const USDC: u64 = 1_000_000;
pub const TOKEN_PROGRAM: Pubkey = anchor_spl::token::ID;
pub const ATA_PROGRAM: Pubkey = anchor_spl::associated_token::ID;

/// Cuenta asociada (ATA) de `dueno` para `mint`: la bóveda es la ATA de la remesa.
pub fn ata(dueno: Pubkey, mint: Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[dueno.as_ref(), TOKEN_PROGRAM.as_ref(), mint.as_ref()], &ATA_PROGRAM).0
}

pub struct Escenario {
    pub svm: LiteSVM,
    pub hijo: Keypair,
    pub mama: Keypair,
    pub coral: Keypair,
    pub mint: Pubkey,
    pub hijo_token: Pubkey,
    pub coral_token: Pubkey,
    pub remesa: Pubkey,
    pub boveda: Pubkey,
}

// --- cuentas SPL armadas a mano (layout del programa de tokens) ---

pub fn coption_pubkey(dato: Option<Pubkey>) -> Vec<u8> {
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

pub fn crear_mint(svm: &mut LiteSVM, autoridad: Pubkey) -> Pubkey {
    let mint = Pubkey::new_unique();
    let mut data = coption_pubkey(Some(autoridad));
    data.extend_from_slice(&0u64.to_le_bytes()); // supply
    data.push(6); // decimales, como USDC
    data.push(1); // inicializada
    data.extend(coption_pubkey(None)); // freeze authority
    guardar(svm, mint, data);
    mint
}

pub fn crear_cuenta_token(svm: &mut LiteSVM, mint: Pubkey, dueno: Pubkey, monto: u64) -> Pubkey {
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

pub fn guardar(svm: &mut LiteSVM, clave: Pubkey, data: Vec<u8>) {
    let lamports = svm.minimum_balance_for_rent_exemption(data.len());
    svm.set_account(clave, Account { lamports, data, owner: TOKEN_PROGRAM, executable: false, rent_epoch: 0 })
        .unwrap();
}

pub fn saldo(svm: &LiteSVM, cuenta: Pubkey) -> u64 {
    let data = svm.get_account(&cuenta).unwrap().data;
    u64::from_le_bytes(data[64..72].try_into().unwrap())
}

pub fn leer<T: AccountDeserialize>(svm: &LiteSVM, clave: Pubkey) -> T {
    let data = svm.get_account(&clave).unwrap().data;
    T::try_deserialize(&mut data.as_slice()).unwrap()
}

pub fn enviar(svm: &mut LiteSVM, ix: Instruction, firmantes: &[&Keypair]) -> Result<(), String> {
    let pagador = firmantes[0].pubkey();
    let msg = Message::new_with_blockhash(&[ix], Some(&pagador), &svm.latest_blockhash());
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), firmantes).unwrap();
    svm.send_transaction(tx).map(|_| ()).map_err(|e| e.meta.logs.join("\n"))
}

// --- instrucciones ---

pub fn registrar_comercio(e: &mut Escenario, wallet: &Keypair, nombre: &str, categoria: u8) -> Pubkey {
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

pub fn pagar(e: &mut Escenario, firmante: &Keypair, comercio_wallet: Pubkey, comercio_token: Pubkey, monto: u64) -> Result<Pubkey, String> {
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
pub fn escenario() -> Escenario {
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
    let boveda = ata(remesa, mint);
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
            associated_token_program: ATA_PROGRAM,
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


pub fn repartir(e: &mut Escenario, firmante: &Keypair, recibo: Pubkey, splits: [u64; 4]) -> Result<(), String> {
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::Reclassify { splits, factura_hash: [7u8; 32] }.data(),
        remesa::accounts::Reclassify { beneficiario: firmante.pubkey(), remesa: e.remesa, recibo }
            .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[firmante])
}

pub fn cambiar_limite(e: &mut Escenario, firmante: &Keypair, categoria: u8, limite: u64) -> Result<(), String> {
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::SetBolsillo { categoria, limite }.data(),
        remesa::accounts::SetBolsillo { hijo: firmante.pubkey(), remesa: e.remesa }.to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[firmante])
}

/// Registra Coral y Rosa paga `monto` ahí. Devuelve el recibo.
pub fn pago_en_coral(e: &mut Escenario, monto: u64) -> Pubkey {
    let coral = e.coral.insecure_clone();
    let (comercio, _) = Pubkey::find_program_address(&[remesa::COMERCIO_SEED, coral.pubkey().as_ref()], &remesa::id());
    if e.svm.get_account(&comercio).is_none() {
        registrar_comercio(e, &coral, "Coral Hipermercados", 2);
    }
    let mama = e.mama.insecure_clone();
    let ct = e.coral_token;
    pagar(e, &mama, coral.pubkey(), ct, monto).unwrap()
}

/// Registra una farmacia (salud) con su cuenta de USDC. Devuelve (wallet, cuenta de token).
pub fn farmacia(e: &mut Escenario) -> (Keypair, Pubkey) {
    let f = Keypair::new();
    e.svm.airdrop(&f.pubkey(), 1_000_000_000).unwrap();
    let token = crear_cuenta_token(&mut e.svm, e.mint, f.pubkey(), 0);
    registrar_comercio(e, &f, "Farmacia Don Bosco", 0);
    (f, token)
}

pub fn pagar_emergencia(e: &mut Escenario, comercio_wallet: Pubkey, comercio_token: Pubkey, monto: u64) -> Result<Pubkey, String> {
    let mama = e.mama.insecure_clone();
    let (comercio, _) = Pubkey::find_program_address(&[remesa::COMERCIO_SEED, comercio_wallet.as_ref()], &remesa::id());
    let n = leer::<remesa::state::Remesa>(&e.svm, e.remesa).num_recibos;
    let (recibo, _) = Pubkey::find_program_address(&[remesa::RECIBO_SEED, e.remesa.as_ref(), &n.to_le_bytes()], &remesa::id());
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::EmergencyPay { monto }.data(),
        remesa::accounts::Pay {
            beneficiario: mama.pubkey(),
            pagador: mama.pubkey(),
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
    enviar(&mut e.svm, ix, &[&mama]).map(|_| recibo)
}

pub fn retirar(e: &mut Escenario, firmante: &Keypair, destino: Pubkey, monto: u64) -> Result<(), String> {
    let ix = Instruction::new_with_bytes(
        remesa::id(),
        &remesa::instruction::Withdraw { monto }.data(),
        remesa::accounts::Withdraw {
            hijo: firmante.pubkey(),
            remesa: e.remesa,
            mint: e.mint,
            boveda: e.boveda,
            destino,
            token_program: TOKEN_PROGRAM,
        }
        .to_account_metas(None),
    );
    enviar(&mut e.svm, ix, &[firmante])
}
