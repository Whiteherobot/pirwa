// Prueba de A1: conectar con Phantom y firmar una transacción en devnet.
// Se firma con la interfaz Billetera (signTransaction) y la envía la app,
// que es el mismo camino que usará client.ts para pay().

import { useState } from "react";
import { useConnect, useDisconnect, usePhantom, useSolana } from "@phantom/react-sdk";
import { Buffer } from "buffer";
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { crearBilleteraPhantom } from "./wallet/phantom";

const RPC = import.meta.env.VITE_RPC_URL ?? "https://api.devnet.solana.com";
const MEMO = new PublicKey("MemoSq4gqABAXKb96qnH8TysNMCXwTP6wCX2ByonUJAqaAs");
const conGoogle = Boolean(import.meta.env.VITE_PHANTOM_APP_ID);

const recortar = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;

export default function PruebaBilletera() {
  const { isConnected, isConnecting } = usePhantom();
  const { connect, error: errorConexion } = useConnect();
  const { disconnect } = useDisconnect();
  const { solana } = useSolana();
  const [estado, setEstado] = useState("");
  const [firma, setFirma] = useState("");
  const [saldo, setSaldo] = useState<number | null>(null);
  const conexion = new Connection(RPC, "confirmed");

  const correr = async (paso: string, fn: () => Promise<void>) => {
    setEstado(paso);
    try {
      await fn();
    } catch (e) {
      setEstado(`Error: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const verSaldo = () =>
    correr("Leyendo saldo…", async () => {
      const lamports = await conexion.getBalance(new PublicKey(solana.publicKey!));
      setSaldo(Number(lamports) / LAMPORTS_PER_SOL);
      setEstado("");
    });

  const pedirSol = () =>
    correr("Pidiendo 1 SOL de prueba…", async () => {
      const sig = await conexion.requestAirdrop(new PublicKey(solana.publicKey!), LAMPORTS_PER_SOL);
      await conexion.confirmTransaction(sig, "confirmed");
      await verSaldo();
    });

  const firmarMemo = () =>
    correr("Esperando la firma en Phantom…", async () => {
      const billetera = crearBilleteraPhantom(solana);
      const yo = new PublicKey(billetera.publicKey);
      const { blockhash, lastValidBlockHeight } = await conexion.getLatestBlockhash();
      const tx = new Transaction({ feePayer: yo, blockhash, lastValidBlockHeight }).add(
        new TransactionInstruction({
          programId: MEMO,
          keys: [{ pubkey: yo, isSigner: true, isWritable: false }],
          data: Buffer.from("remesa · prueba A1"),
        }),
      );
      const firmada = await billetera.signTransaction(tx);
      setEstado("Enviando a devnet…");
      const sig = await conexion.sendRawTransaction(await firmada.serialize());
      await conexion.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
      setFirma(sig);
      setEstado("Listo: firmada y confirmada en devnet.");
    });

  return (
    <main style={{ maxWidth: 560, margin: "48px auto", padding: 16, display: "grid", gap: 16 }}>
      <h1>Prueba de billetera (A1)</h1>

      {!isConnected ? (
        <div style={{ display: "grid", gap: 8 }}>
          <button disabled={isConnecting} onClick={() => connect({ provider: "injected" })}>
            Conectar extensión de Phantom
          </button>
          <button
            disabled={isConnecting || !conGoogle}
            onClick={() => connect({ provider: "google" })}
            title={conGoogle ? "" : "Falta VITE_PHANTOM_APP_ID en .env.local"}
          >
            Entrar con Google {conGoogle ? "" : "(falta appId)"}
          </button>
          {errorConexion && <p>Error al conectar: {errorConexion.message}</p>}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          <p>
            Conectado: <code title={solana.publicKey ?? ""}>{recortar(solana.publicKey ?? "")}</code>
            {saldo !== null && <> · {saldo} SOL</>}
          </p>
          <button onClick={verSaldo}>Ver saldo en devnet</button>
          <button onClick={pedirSol}>Pedir 1 SOL de prueba</button>
          <button onClick={firmarMemo}>Firmar memo en devnet</button>
          <button onClick={() => disconnect()}>Salir</button>
        </div>
      )}

      {estado && <p>{estado}</p>}
      {firma && (
        <a href={`https://explorer.solana.com/tx/${firma}?cluster=devnet`} target="_blank" rel="noreferrer">
          Ver en el explorador: {recortar(firma)}
        </a>
      )}
    </main>
  );
}
