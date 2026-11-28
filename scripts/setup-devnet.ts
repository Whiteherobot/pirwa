// Prepara devnet para la demo. Se puede correr varias veces: reutiliza lo que ya existe.
//  - crea las wallets de la demo (scripts/.keys, no se suben al repo)
//  - crea el USDC de prueba (6 decimales) y le da 1000 al hijo
//  - registra Farmacia Don Bosco, Coral y Escuela San José
//  - crea la remesa de Diego para Rosa (60/80/100/40, emergencia 100) y la recarga con 380
//  - escribe sdk/devnet.json con todas las direcciones públicas
//
// Uso: yarn devnet:setup   (paga con ~/.config/solana/id.json)
//      BENEFICIARIO=<wallet Pollar de la mamá> yarn devnet:setup

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import {
  BN,
  billeteraDesdeKeypair,
  crearClienteReal,
  crearPrograma,
  pdaBoveda,
  pdaComercio,
  pdaRemesa,
  PROGRAM_ID,
} from "@remesa/sdk/client";
import { Bolsillo, usd } from "@remesa/sdk";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const RPC = process.env.RPC_URL ?? "https://api.devnet.solana.com";
const SALIDA = path.join(aqui, "../sdk/devnet.json");
const CLAVES = path.join(aqui, ".keys");

const connection = new Connection(RPC, "confirmed");
const leerKeypair = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(f, "utf8"))));
const pagador = leerKeypair(path.join(os.homedir(), ".config/solana/id.json"));

function clave(nombre: string): Keypair {
  fs.mkdirSync(CLAVES, { recursive: true });
  const f = path.join(CLAVES, `${nombre}.json`);
  if (fs.existsSync(f)) return leerKeypair(f);
  const kp = Keypair.generate();
  fs.writeFileSync(f, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

async function darSol(destino: PublicKey, sol: number) {
  const actual = await connection.getBalance(destino);
  const falta = Math.round(sol * LAMPORTS_PER_SOL) - actual;
  if (falta <= 0) return;
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: pagador.publicKey, toPubkey: destino, lamports: falta }));
  await sendAndConfirmTransaction(connection, tx, [pagador]);
}

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

const previo = fs.existsSync(SALIDA) ? JSON.parse(fs.readFileSync(SALIDA, "utf8")) : {};

async function main() {
  console.log("Pagador:", pagador.publicKey.toBase58(), (await connection.getBalance(pagador.publicKey)) / LAMPORTS_PER_SOL, "SOL");

  // NUEVA=1 empieza una remesa limpia: guarda la wallet del hijo anterior y crea otra,
  // así la PDA de la remesa es nueva y los bolsillos arrancan en cero.
  const archivoHijo = path.join(CLAVES, "hijo.json");
  if (process.env.NUEVA && fs.existsSync(archivoHijo)) {
    fs.renameSync(archivoHijo, path.join(CLAVES, `hijo-${Date.now()}.json`));
    console.log("Remesa nueva: wallet de hijo nueva");
  }
  const hijo = clave("hijo");
  // BENEFICIARIO=<dirección> usa la wallet real de la mamá (Phantom) en vez de la de prueba.
  const mamaKp = process.env.BENEFICIARIO ? null : clave("mama");
  const mama = { publicKey: mamaKp ? mamaKp.publicKey : new PublicKey(process.env.BENEFICIARIO!) };
  const comercios: { nombre: string; categoria: Bolsillo; kp: Keypair }[] = [
    { nombre: "Farmacia Don Bosco", categoria: "salud", kp: clave("farmacia") },
    { nombre: "Coral Hipermercados", categoria: "comida", kp: clave("coral") },
    { nombre: "Escuela San José", categoria: "escuela", kp: clave("escuela") },
  ];
  const tienda = clave("tienda-no-registrada");

  console.log("SOL para comisiones y arriendo…");
  await darSol(hijo.publicKey, 0.05);
  await darSol(mama.publicKey, 0.1);
  for (const c of comercios) await darSol(c.kp.publicKey, 0.02);

  let mint: PublicKey;
  if (previo.mint) {
    mint = new PublicKey(previo.mint);
  } else {
    console.log("Creando USDC de prueba…");
    mint = await createMint(connection, pagador, pagador.publicKey, null, 6);
    // Se guarda enseguida para no crear otro mint si el script se corta.
    fs.writeFileSync(SALIDA, JSON.stringify({ ...previo, mint: mint.toBase58() }, null, 2) + "\n");
  }

  // De a una y con pausa: el RPC público de devnet corta con 429 si se le pide mucho junto.
  const ata = async (dueno: PublicKey) => {
    await pausa(800);
    return (await getOrCreateAssociatedTokenAccount(connection, pagador, mint, dueno)).address;
  };
  const hijoToken = await ata(hijo.publicKey);
  const tokens: PublicKey[] = [];
  for (const c of comercios) tokens.push(await ata(c.kp.publicKey));
  const tiendaToken = await ata(tienda.publicKey);

  const saldoHijo = BigInt((await connection.getTokenAccountBalance(hijoToken)).value.amount);
  if (saldoHijo < usd(500)) {
    console.log("Dando 1000 USDC de prueba al hijo…");
    await mintTo(connection, pagador, mint, hijoToken, pagador, usd(1000));
  }

  for (const c of comercios) {
    await pausa(800);
    const existe = await connection.getAccountInfo(pdaComercio(c.kp.publicKey));
    if (existe) continue;
    console.log("Registrando", c.nombre);
    const cliente = crearClienteReal({
      connection,
      billetera: billeteraDesdeKeypair(c.kp),
      hijo: hijo.publicKey.toBase58(),
      beneficiario: mama.publicKey.toBase58(),
      mint: mint.toBase58(),
    });
    await cliente.registerMerchant(c.nombre, c.categoria);
  }

  const remesa = pdaRemesa(hijo.publicKey, mama.publicKey);
  const boveda = pdaBoveda(remesa, mint);
  if (!(await connection.getAccountInfo(remesa))) {
    console.log("Creando la remesa de Diego para Rosa…");
    const program = crearPrograma(connection, billeteraDesdeKeypair(hijo));
    await program.methods
      .initializeRemesa([usd(60), usd(80), usd(100), usd(40)].map((x) => new BN(x.toString())), new BN(usd(100).toString()))
      .accountsPartial({
        hijo: hijo.publicKey,
        beneficiario: mama.publicKey,
        mint,
        remesa,
        boveda,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const clienteHijo = crearClienteReal({
      connection,
      billetera: billeteraDesdeKeypair(hijo),
      hijo: hijo.publicKey.toBase58(),
      beneficiario: mama.publicKey.toBase58(),
      mint: mint.toBase58(),
    });
    console.log("Recargando 380 USDC…");
    await clienteHijo.fund(usd(380));

    // Historia de la demo: ayer Rosa pagó 12 en la farmacia y ya lo repartió a salud.
    // Así el total arranca en 368, como en las pantallas.
    if (mamaKp) {
      console.log("Pago previo de la demo: 12 en Farmacia Don Bosco, repartido a salud…");
      const clienteMama = crearClienteReal({
        connection,
        billetera: billeteraDesdeKeypair(mamaKp),
        hijo: hijo.publicKey.toBase58(),
        beneficiario: mama.publicKey.toBase58(),
        mint: mint.toBase58(),
      });
      const previoPago = await clienteMama.pay(comercios[0].kp.publicKey.toBase58(), usd(12));
      await pausa(800);
      await clienteMama.reclassify(previoPago.id, { salud: usd(12) });
    } else {
      console.log("Con BENEFICIARIO no se hace el pago previo de 12: la mamá firma desde su propia wallet.");
    }
  }

  const salida = {
    rpc: RPC,
    programId: PROGRAM_ID.toBase58(),
    mint: mint.toBase58(),
    hijo: hijo.publicKey.toBase58(),
    beneficiario: mama.publicKey.toBase58(),
    remesa: remesa.toBase58(),
    boveda: boveda.toBase58(),
    comercios: comercios.map((c, i) => ({
      nombre: c.nombre,
      categoria: c.categoria,
      wallet: c.kp.publicKey.toBase58(),
      token: tokens[i].toBase58(),
    })),
    tiendaNoRegistrada: { wallet: tienda.publicKey.toBase58(), token: tiendaToken.toBase58() },
  };
  fs.writeFileSync(SALIDA, JSON.stringify(salida, null, 2) + "\n");
  console.log("Listo. Direcciones en sdk/devnet.json");
  console.log("Saldo de la bóveda:", (await connection.getTokenAccountBalance(boveda)).value.uiAmountString, "USDC");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
