# app

Carpeta de Andrés. App web con Vite + React + TypeScript.

Pantallas y estilos: https://claude.ai/artifact/MC5iZPhNE9p7RM6GcQw1TF

## Cómo usar el sdk

```ts
import { Connection } from "@solana/web3.js";
import { crearCliente, DEVNET, usd, aDolares } from "../sdk";

// Mientras armas pantallas: datos simulados
const cliente = crearCliente({ usarMock: true });

// Contra el programa real en devnet (ya desplegado)
const real = crearCliente({
  usarMock: false,
  connection: new Connection(DEVNET.rpc, "confirmed"),
  billetera,                       // Pollar o Phantom: { publicKey, signTransaction }
  hijo: DEVNET.hijo,
  beneficiario: DEVNET.beneficiario,
  mint: DEVNET.mint,
});

const remesa = await cliente.getRemesa();                 // saldo y bolsillos
const recibo = await cliente.pay(comercio, usd(5.2));     // estado "por_repartir"
const dejar = cliente.onRecibo((r) => console.log(r));    // panel del hijo, en vivo
```

- Montos en micro-USDC (`bigint`): usa `usd(5.2)` para crear y `aDolares(m)` para mostrar.
- Los errores llegan como `ErrorRemesa` con `codigo` (por ejemplo `comercio_no_registrado`). Muestra el `message`, ya está escrito para la mamá.
- `DEVNET.comercios` trae Farmacia Don Bosco, Coral y Escuela San José con su `wallet`. El QR del comercio lleva esa wallet y el monto; la app llama a `pay(wallet, monto)`.
- `DEVNET.tiendaNoRegistrada` sirve para mostrar el rechazo en la demo.
- En el cliente real funcionan todos los métodos: `getRemesa`, `listRecibos`, `onRecibo`, `getComercio`, `fund`, `setBolsillo`, `withdraw`, `pay`, `reclassify`, `emergencyPay` y `registerMerchant`. Un recibo de emergencia llega con `emergencia: true`: en el panel del hijo muéstralo como aviso.

## En el navegador

Anchor usa `Buffer` de Node. En Vite agrega `vite-plugin-node-polyfills` (o define `globalThis.Buffer` con el paquete `buffer`) antes de crear el cliente real.

## Wallet de la mamá con Pollar

Cuando tengas la dirección de la wallet que crea Pollar al entrar con Google, pásala a Michi. Él corre `BENEFICIARIO=<dirección> yarn devnet:setup` y la remesa de la demo queda a nombre de esa wallet. Para darle USDC de prueba a cualquier wallet: `yarn devnet:usdc <dirección> <monto>`.

## Orden de trabajo

A1 Pollar login de prueba · A2 esqueleto · A3 pantallas de la mamá · A4 login real en devnet · A5 Mis pagos y repartir · A6 hijo · A7 comercio.
