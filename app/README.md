# app

Carpeta de Andrés. App web con Vite + React + TypeScript.

Pantallas y estilos: https://claude.ai/artifact/MC5iZPhNE9p7RM6GcQw1TF

## Cómo usar el sdk

```ts
import { crearCliente, usd, aDolares } from "../sdk";

const cliente = crearCliente({ usarMock: import.meta.env.VITE_USE_MOCK === "true" });

const remesa = await cliente.getRemesa();      // saldo y bolsillos
const recibo = await cliente.pay(comercio, usd(5.2));  // estado "por_repartir"
await cliente.reclassify(recibo.id, { escuela: usd(2.5), salud: usd(1.2), comida: usd(1.5) });
const dejar = cliente.onRecibo((r) => console.log("nuevo recibo", r)); // panel del hijo
```

- Montos en micro-USDC (`bigint`): usa `usd(5.2)` para crear y `aDolares(m)` para mostrar.
- Los errores llegan como `ErrorRemesa` con `codigo` (por ejemplo `comercio_no_registrado`). Muestra el `message`, ya está escrito para la mamá.
- Comercios de prueba en el mock: `COMERCIOS_DEMO` (farmacia, Coral, escuela). Sus direcciones sirven para generar QR de prueba.
- La billetera (Pollar o Phantom) va detrás de la interfaz `Billetera` de `sdk/types.ts`.

## Billetera: decisión (A1, 27 nov)

**Firmamos con Phantom Connect (`@phantom/react-sdk`), no con la billetera de Google de Pollar.**

- Pollar (`@pollar/core` 0.12): su billetera de Google en Solana solo hace `operation: "payment"` (transferencias). Llamar a un programa (`invoke_contract`) existe solo para Stellar. Su `signSolanaTransaction` firma transacciones arbitrarias, pero solo con una billetera externa conectada, nunca con la de Google. No puede firmar `pay`.
- Phantom Connect: entra con Google o Apple (billetera embebida, sin claves que anotar) o con la extensión. Firma transacciones arbitrarias de Solana, funciona en devnet y permite que la app pague la comisión (`presignTransaction`, que requiere un backend).
- Requisito: crear la app en phantom.com/portal para obtener el `appId` y registrar `http://localhost:5173` como origen y URL de retorno.
- Prueba (A1): `npm install && npm run dev` → http://localhost:5173. Conecta la extensión de Phantom en devnet, pide SOL de prueba y firma un memo con `Billetera.signTransaction`. Con `VITE_PHANTOM_APP_ID` en `app/.env.local` se habilita "Entrar con Google".
- `@solana/web3.js` fijado en 1.99: es la que usan Phantom y Anchor; la 3.x rompe la firma.
- Pollar queda solo para rampa y retiro a banco, y está por confirmar: sus rampas documentadas son de Brasil, Bolivia y Argentina, no de Ecuador.

## Orden de trabajo

A1 Pollar login de prueba · A2 esqueleto · A3 pantallas de la mamá · A4 login real en devnet · A5 Mis pagos y repartir · A6 hijo · A7 comercio.
