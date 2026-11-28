// Cliente real contra el programa en devnet. Implementa la misma interfaz que mock.ts.

import * as anchorNs from "@anchor-lang/core";
import type { Idl, Program as TProgram } from "@anchor-lang/core";

// En Node, Anchor se carga como CommonJS y sus exports viven en `default`;
// en el navegador (Vite) vienen como exports normales. Esto cubre los dos casos.
const anchor = ((anchorNs as { default?: typeof anchorNs }).default ?? anchorNs) as typeof anchorNs;
export const { AnchorProvider, BN, Program } = anchor;
type BN = InstanceType<typeof anchor.BN>;
type Program<T extends Idl> = TProgram<T>;
import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import idlJson from "./idl/remesa.json" with { type: "json" };
import type { Remesa as RemesaPrograma } from "./idl/remesa";
import {
  BOLSILLOS,
  Billetera,
  Bolsillo,
  Cliente,
  CodigoError,
  ErrorRemesa,
  Recibo,
  Remesa,
} from "./types";

export const PROGRAM_ID = new PublicKey(idlJson.address);

const texto = (s: string) => new TextEncoder().encode(s);
const u64le = (n: bigint) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, n, true);
  return b;
};
const pda = (semillas: Uint8Array[]) => PublicKey.findProgramAddressSync(semillas, PROGRAM_ID)[0];

export const pdaRemesa = (hijo: PublicKey, beneficiario: PublicKey) =>
  pda([texto("remesa"), hijo.toBytes(), beneficiario.toBytes()]);
/** La bóveda es la cuenta asociada (ATA) de la remesa: pagarle a la remesa = recargar. */
export const pdaBoveda = (remesa: PublicKey, mint: PublicKey) => getAssociatedTokenAddressSync(mint, remesa, true);
export const pdaComercio = (wallet: PublicKey) => pda([texto("comercio"), wallet.toBytes()]);
export const pdaRecibo = (remesa: PublicKey, n: bigint) => pda([texto("recibo"), remesa.toBytes(), u64le(n)]);

const aBigint = (x: BN | { toString(): string }) => BigInt(x.toString());
const aBN = (x: bigint) => new BN(x.toString());

export function billeteraDesdeKeypair(kp: Keypair): Billetera {
  return {
    publicKey: kp.publicKey.toBase58(),
    async signTransaction<T>(tx: T) {
      (tx as unknown as Transaction).partialSign(kp);
      return tx;
    },
  };
}

export function crearPrograma(connection: Connection, billetera: Billetera) {
  const wallet = {
    publicKey: new PublicKey(billetera.publicKey),
    signTransaction: <T>(tx: T) => billetera.signTransaction(tx),
    signAllTransactions: <T>(txs: T[]) => Promise.all(txs.map((t) => billetera.signTransaction(t))),
  };
  const provider = new AnchorProvider(connection, wallet as never, { commitment: "confirmed" });
  return new Program(idlJson as Idl, provider) as unknown as Program<RemesaPrograma>;
}

/** Error de una transacción que llegó a la red y el programa rechazó (ver `enviarSinSimular`). */
class RechazoEnCadena extends Error {
  constructor(public firma: string, public logs: string[]) {
    super(`Transacción rechazada en la red: ${firma}`);
  }
}

/**
 * Espera a que la firma quede confirmada consultando su estado cada segundo.
 * Devuelve el error de la transacción (null si salió bien). Lanza si vence el blockhash.
 */
async function confirmarPorConsulta(connection: Connection, firma: string, ultimoBloque: number): Promise<unknown> {
  for (let i = 0; ; i++) {
    const { value } = await connection.getSignatureStatuses([firma]);
    const estado = value[0];
    if (estado && (estado.confirmationStatus === "confirmed" || estado.confirmationStatus === "finalized")) return estado.err;
    // Cada tanto se revisa si el blockhash ya venció (la transacción ya no puede entrar).
    if (i % 5 === 4 && (await connection.getBlockHeight("confirmed")) > ultimoBloque) {
      throw new Error(`La transacción ${firma} venció sin confirmarse (block height exceeded).`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

function traducirError(e: unknown): never {
  const err = e as { error?: { errorCode?: { code?: string } }; logs?: string[]; message?: string; firma?: string };
  const txt = [err.error?.errorCode?.code, ...(err.logs ?? []), err.message].join(" ");
  // Anchor deja en los logs "Error Code: <Nombre>": es lo que mostramos como código del programa.
  const codigoPrograma = err.error?.errorCode?.code ?? txt.match(/Error Code: (\w+)/)?.[1];
  const rechazo = (codigo: CodigoError, mensaje: string) => new ErrorRemesa(codigo, mensaje, err.firma, codigoPrograma);
  if (/ComercioNoRegistrado|AccountNotInitialized/.test(txt))
    throw rechazo("comercio_no_registrado", "Este comercio no está registrado. No se le cobró nada.");
  if (/SaldoInsuficiente|insufficient funds/.test(txt))
    throw rechazo("saldo_insuficiente", "No alcanza el saldo. No se le cobró nada.");
  if (/SumaNoCuadra/.test(txt)) throw rechazo("suma_no_cuadra", "La suma de los bolsillos no es igual al pago.");
  if (/ReciboYaRepartido/.test(txt)) throw rechazo("recibo_ya_repartido", "Este pago ya fue repartido.");
  if (/EmergenciaSoloSalud/.test(txt)) throw rechazo("emergencia_solo_salud", "La emergencia solo sirve para salud.");
  throw e;
}

export interface OpcionesClienteReal {
  connection: Connection;
  billetera: Billetera; // quien firma: el hijo, la mamá o el comercio, según la pantalla
  hijo: string;
  beneficiario: string;
  mint: string;
  /**
   * Modo demo: `pay` y `emergencyPay` se envían sin simulación previa (skipPreflight).
   * Si el programa los rechaza, el rechazo queda como transacción fallida en la red
   * y su firma viaja en `ErrorRemesa.firma`, para abrirla en el explorador.
   * Cuesta la comisión de la red aunque falle.
   */
  rechazosEnCadena?: boolean;
  /**
   * Lado del comercio: listRecibos y onRecibo traen los recibos que le pagaron a esta
   * wallet desde cualquier remesa, en vez de los de la remesa hijo ↔ beneficiario.
   */
  recibosDeComercio?: string;
}

export function crearClienteReal(op: OpcionesClienteReal): Cliente {
  const program = crearPrograma(op.connection, op.billetera);
  const yo = new PublicKey(op.billetera.publicKey);
  const mint = new PublicKey(op.mint);

  /**
   * Firma, envía y confirma una transacción armada con Anchor.
   * La confirmación consulta el estado de la firma cada segundo (HTTP), sin depender del
   * WebSocket del RPC: el devnet público corta los WebSocket con 429 cuando hay carga.
   * `simular` = false: va sin simulación previa y, si el programa la rechaza, el rechazo queda
   * en la red y se lanza RechazoEnCadena con su firma y sus logs.
   */
  async function enviar(armar: { transaction(): Promise<Transaction> }, simular = true): Promise<string> {
    const tx = await armar.transaction();
    const { blockhash, lastValidBlockHeight } = await op.connection.getLatestBlockhash("confirmed");
    tx.feePayer = yo;
    tx.recentBlockhash = blockhash;
    const firmada = await op.billetera.signTransaction(tx);
    const firma = await op.connection.sendRawTransaction(firmada.serialize(), { skipPreflight: !simular, preflightCommitment: "confirmed", maxRetries: 5 });
    const fallo = await confirmarPorConsulta(op.connection, firma, lastValidBlockHeight);
    if (!fallo) return firma;
    // Los logs dicen qué regla del programa la rechazó. A veces tardan un momento en estar.
    for (let i = 0; i < 5; i++) {
      const det = await op.connection.getTransaction(firma, { commitment: "confirmed", maxSupportedTransactionVersion: 0 });
      if (det?.meta) throw new RechazoEnCadena(firma, det.meta.logMessages ?? []);
      await new Promise((r) => setTimeout(r, 800));
    }
    throw new RechazoEnCadena(firma, [JSON.stringify(fallo)]);
  }

  /** pay y emergencyPay: con rechazosEnCadena van sin simular (el rechazo queda en la red). */
  const enviarPago = (armar: { transaction(): Promise<Transaction> }) => enviar(armar, !op.rechazosEnCadena);
  const remesa = pdaRemesa(new PublicKey(op.hijo), new PublicKey(op.beneficiario));
  const boveda = pdaBoveda(remesa, mint);
  // Recibo: discriminador (8) · remesa (32) · id (8) · comercio (32) …
  const filtroRecibos = op.recibosDeComercio
    ? { memcmp: { offset: 48, bytes: op.recibosDeComercio } }
    : { memcmp: { offset: 8, bytes: remesa.toBase58() } };

  type CuentaRecibo = Awaited<ReturnType<typeof program.account.recibo.fetch>>;
  const aRecibo = (direccion: PublicKey, r: CuentaRecibo, firma?: string): Recibo => {
    const splits: Partial<Record<Bolsillo, bigint>> = {};
    r.splits.forEach((s, i) => {
      if (!s.isZero()) splits[BOLSILLOS[i]] = aBigint(s);
    });
    const hash = Array.from(r.facturaHash, (b) => b.toString(16).padStart(2, "0")).join("");
    return {
      id: direccion.toBase58(),
      monto: aBigint(r.monto),
      comercio: r.comercio.toBase58(),
      fecha: Number(r.fecha.toString()),
      estado: "repartido" in r.estado ? "repartido" : "por_repartir",
      emergencia: r.emergencia,
      splits: Object.keys(splits).length ? splits : undefined,
      facturaHash: /^0+$/.test(hash) ? undefined : hash,
      firma,
    };
  };

  return {
    async getRemesa(): Promise<Remesa> {
      const r = await program.account.remesa.fetch(remesa);
      const saldo = await op.connection.getTokenAccountBalance(boveda);
      const bolsillos = Object.fromEntries(
        BOLSILLOS.map((b, i) => [b, { limite: aBigint(r.bolsillos[i].limite), gastado: aBigint(r.bolsillos[i].gastado) }]),
      ) as Remesa["bolsillos"];
      return {
        direccion: remesa.toBase58(),
        hijo: r.hijo.toBase58(),
        beneficiario: r.beneficiario.toBase58(),
        total: BigInt(saldo.value.amount),
        emergencia: aBigint(r.emergencia),
        bolsillos,
      };
    },

    async listRecibos() {
      const todos = await program.account.recibo.all([filtroRecibos]);
      return todos
        .sort((a, b) => b.account.id.cmp(a.account.id))
        .map((x) => aRecibo(x.publicKey, x.account));
    },

    onRecibo(cb) {
      // Lo ya visto (id → estado) para no avisar dos veces lo mismo.
      const vistos = new Map<string, string>();
      const avisar = (r: Recibo) => {
        if (vistos.get(r.id) === r.estado) return;
        vistos.set(r.id, r.estado);
        cb(r);
      };
      const id = op.connection.onProgramAccountChange(
        PROGRAM_ID,
        (info) => {
          try {
            const r = program.coder.accounts.decode("recibo", info.accountInfo.data) as CuentaRecibo;
            if (op.recibosDeComercio ? r.comercio.toBase58() === op.recibosDeComercio : r.remesa.equals(remesa)) avisar(aRecibo(info.accountId, r));
          } catch {
            // no es un recibo
          }
        },
        "confirmed",
        [filtroRecibos],
      );
      // Respaldo: si el WebSocket del RPC falla (429 en devnet), igual llegan cada 4 s.
      let vivo = true;
      let primera = true;
      const consultar = async () => {
        try {
          const todos = await program.account.recibo.all([filtroRecibos]);
          for (const x of todos) {
            const r = aRecibo(x.publicKey, x.account);
            if (primera) vistos.set(r.id, r.estado); // lo que ya estaba no es nuevo
            else avisar(r);
          }
          primera = false;
        } catch {
          // red: se reintenta en la próxima vuelta
        }
        if (vivo) setTimeout(consultar, 4000);
      };
      void consultar();
      return () => {
        vivo = false;
        void op.connection.removeProgramAccountChangeListener(id);
      };
    },

    async getComercio(direccion) {
      let wallet: PublicKey;
      try {
        wallet = new PublicKey(direccion);
      } catch {
        return null;
      }
      const c = await program.account.comercio.fetchNullable(pdaComercio(wallet));
      if (!c) return null;
      return { direccion, nombre: c.nombre, categoria: BOLSILLOS[c.categoria], registrado: c.registrado };
    },

    async fund(monto) {
      return enviar(program.methods
        .fund(aBN(monto))
        .accountsPartial({
          hijo: yo,
          remesa,
          mint,
          origen: getAssociatedTokenAddressSync(mint, yo),
          boveda,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        );
    },

    async pay(comercio, monto) {
      const wallet = new PublicKey(comercio);
      const n = aBigint((await program.account.remesa.fetch(remesa)).numRecibos);
      const recibo = pdaRecibo(remesa, n);
      let firma: string;
      try {
        firma = await enviarPago(
          program.methods
          .pay(aBN(monto))
          .accountsPartial({
            beneficiario: yo,
            pagador: yo,
            remesa,
            mint,
            boveda,
            comercio: pdaComercio(wallet),
            comercioToken: getAssociatedTokenAddressSync(mint, wallet),
            recibo,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          }),
        );
      } catch (e) {
        traducirError(e);
      }
      return aRecibo(recibo, await program.account.recibo.fetch(recibo), firma);
    },

    async registerMerchant(nombre, categoria) {
      return enviar(program.methods
        .registerMerchant(nombre, BOLSILLOS.indexOf(categoria))
        .accountsPartial({ wallet: yo, comercio: pdaComercio(yo), systemProgram: SystemProgram.programId })
        );
    },

    async crearRemesa(limites, emergencia) {
      return enviar(program.methods
        .initializeRemesa(
          BOLSILLOS.map((b) => aBN(limites[b])),
          aBN(emergencia),
        )
        .accountsPartial({
          hijo: yo,
          beneficiario: new PublicKey(op.beneficiario),
          mint,
          remesa,
          boveda,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        );
    },

    async setBolsillo(b, limite) {
      return enviar(program.methods
        .setBolsillo(BOLSILLOS.indexOf(b), aBN(limite))
        .accountsPartial({ hijo: yo, remesa })
        );
    },

    async reclassify(reciboId, splits, facturaHash) {
      const partes = BOLSILLOS.map((b) => aBN(splits[b] ?? 0n));
      const hash = new Array<number>(32).fill(0);
      if (facturaHash) {
        if (!/^[0-9a-f]{64}$/i.test(facturaHash)) throw new Error("facturaHash debe ser sha256 en hex (64 caracteres)");
        for (let i = 0; i < 32; i++) hash[i] = parseInt(facturaHash.slice(i * 2, i * 2 + 2), 16);
      }
      try {
        return await enviar(program.methods
          .reclassify(partes, hash)
          .accountsPartial({ beneficiario: yo, remesa, recibo: new PublicKey(reciboId) })
          );
      } catch (e) {
        traducirError(e);
      }
    },

    async emergencyPay(comercio, monto) {
      const wallet = new PublicKey(comercio);
      const n = aBigint((await program.account.remesa.fetch(remesa)).numRecibos);
      const recibo = pdaRecibo(remesa, n);
      let firma: string;
      try {
        firma = await enviarPago(
          program.methods
          .emergencyPay(aBN(monto))
          .accountsPartial({
            beneficiario: yo,
            pagador: yo,
            remesa,
            mint,
            boveda,
            comercio: pdaComercio(wallet),
            comercioToken: getAssociatedTokenAddressSync(mint, wallet),
            recibo,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          }),
        );
      } catch (e) {
        traducirError(e);
      }
      return aRecibo(recibo, await program.account.recibo.fetch(recibo), firma);
    },

    async withdraw(monto) {
      try {
        return await enviar(program.methods
          .withdraw(aBN(monto))
          .accountsPartial({
            hijo: yo,
            remesa,
            mint,
            boveda,
            destino: getAssociatedTokenAddressSync(mint, yo),
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          );
      } catch (e) {
        traducirError(e);
      }
    },
  };
}
