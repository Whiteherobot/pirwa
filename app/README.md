# app

Carpeta de Andrés. App web con Vite + React + TypeScript.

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

## Billetera: Phantom, no Pollar (decisión A1, 27 nov)

**Firmamos con Phantom Connect (`@phantom/react-sdk`), no con la billetera de Google de Pollar.**

- Pollar (`@pollar/core` 0.12): su billetera de Google en Solana solo hace `operation: "payment"` (transferencias). Llamar a un programa (`invoke_contract`) existe solo para Stellar. Su `signSolanaTransaction` firma transacciones arbitrarias, pero solo con una billetera externa conectada, nunca con la de Google. No puede firmar `pay`.
- Phantom Connect: entra con Google o Apple (billetera embebida, sin claves que anotar) o con la extensión. Firma transacciones de nuestro programa y funciona en devnet. La comisión la paga la propia mamá (0,1 SOL que le da el setup); que la pague la app (`presignTransaction`) necesitaría un backend.
- Pollar queda solo para rampa y retiro a banco, y está por confirmar: sus rampas documentadas son de Brasil, Bolivia y Argentina, no de Ecuador.

**Wallet de la mamá para la demo:** la dirección de su Phantom se le pasa a Michi, que corre `BENEFICIARIO=<dirección> yarn devnet:setup`; la remesa de la demo queda a nombre de esa wallet. Para darle USDC de prueba a cualquier wallet: `yarn devnet:usdc <dirección> <monto>`.

## Estructura de la app (A2)

```bash
cd app && npm install && npm run dev   # http://localhost:5173
```

- `VITE_USE_MOCK=false npm run dev` lee el programa real en devnet (usa `sdk/devnet.json`).
- Rutas: `/` elegir rol · `/mama` · `/hijo` · `/comercio`. Abrir una ruta de rol entra con la cuenta de demo de ese rol.
- `src/lib/sesion.tsx`: rol, billetera y `Cliente`. Las pantallas usan `useSesion()` y no saben si es mock o devnet. En mock hay un solo cliente para toda la app: lo que paga la mamá lo ve el hijo.
- `src/wallet/`: `phantom.ts` (adaptador real), `billetera.ts` (mock y solo lectura).
- `src/estilos/tokens.css`: colores, fuentes y radios del diseño. `src/ui/`: Botón, Tarjeta, Monto, Bolsillo, BarraLimite, Chip, Direccion, TabBar, Hoja.
- QR de cobro (`src/lib/qr.ts`): formato Solana Pay `solana:<wallet del comercio>?amount=5.20`. Solo dirección + monto. La mamá lo lee con la cámara (jsQR) o con "Simular escaneo (demo)", y la app llama a `pay()`.
- `src/lib/formato.ts`: `dinero(m)` → `$1.240,50`, `leerMonto("5,20")` → `5200000n`, `recortar(dir)`.
- La app usa npm y fija `@solana/web3.js` 1.98.0 (igual que el workspace). Los paquetes que importa `../sdk` se resuelven desde `app/node_modules` (`resolve.dedupe` en Vite y `paths` en tsconfig).

## Entrar en devnet (A4)

Con `VITE_USE_MOCK=false` la mamá tiene que entrar con una billetera que firme (`/mama` sin billetera manda a `/mama/entrar`):

- **Entrar con Google**: Phantom Connect, billetera embebida. Aparece solo con `VITE_PHANTOM_APP_ID` en `app/.env.local` (phantom.com/portal; origen `http://localhost:5173`, retorno `http://localhost:5173/volver`).
- **Entrar con Phantom**: la extensión del navegador, en devnet.
- **Usar billetera de prueba (devnet)**: una clave guardada en este navegador. Sirve para probar sin Phantom y de respaldo en la demo.

Si la cuenta no es la `beneficiario` de `sdk/devnet.json`, la app muestra su dirección. Michi corre `BENEFICIARIO=<dirección> yarn devnet:setup`, que crea la remesa y le da 0,1 SOL para comisiones. El faucet por RPC de devnet está cerrado: la app no puede pedir SOL sola.

Después de pagar, "Ver comprobante" abre la transacción en el explorador de devnet.

## Mis pagos y repartir (A5)

- `/mama/pagos`: "Por repartir" y "Ya repartidos". "Sí" reparte todo al bolsillo del comercio con un toque; "Repartir" abre la hoja.
- La hoja avisa en vivo si cuadra y qué parte sale de Libre cuando un bolsillo no alcanza (mismas reglas que `reclassify`, en `src/lib/reparto.ts`).
- Foto de la factura opcional: se guarda solo su sha256 (`facturaHash`), calculado en el navegador.
- El plazo de 3 días es solo informativo: el programa no lo exige.
- "Repartir ahora" (después de pagar) abre la hoja de ese recibo: `/mama/pagos?r=<id>`.

## Panel del hijo (A6)

- `/hijo`: saldo de la bóveda, gasto del mes y recibos **en vivo** (`onRecibo`; en devnet es un websocket). Pestañas Recibos · Bolsillos · Familia. Se ve bien en escritorio y en móvil.
- `/hijo/recibos/:id`: detalle del recibo (por repartir o repartido, factura, enlace al explorador).
- `/hijo/recargar` (`fund`), `/hijo/reglas` (`setBolsillo`), `/hijo/retirar` (`withdraw`). La pestaña Binance muestra la dirección y el QR de la bóveda, pero en devnet se recarga con Billetera.
- En devnet el panel se puede **mirar** sin billetera. Para firmar como hijo, la remesa tiene que estar a nombre de esa billetera: hace falta que `setup-devnet` acepte `HIJO=<dirección>` igual que `BENEFICIARIO`.
- Demo en mock: con `npm run dev`, desde la consola del navegador `__clienteMock.pay("<wallet comercio>", 5_200_000n)` simula a Rosa pagando mientras se muestra el panel. No existe en el build de producción.
- Fuera del MVP: "Crear encargo", "Nuevo bolsillo" (el programa tiene 4 bolsillos fijos), "Pedido de Rosa" y "Pausar pagos".

## Comercio (A7)

- `/comercio`: escribe el monto y muestra el QR de cobro (`solana:<wallet>?amount=<dólares>`, solo dirección + monto). Cuando llega a su dirección un recibo **nuevo** por **ese** monto, pasa solo a `/comercio/recibido`.
- `/comercio/recibido`: pago recibido, comisión $0,00, enlace al recibo y cobros de hoy.
- `/comercio/retirar`: **simulado**. Pollar no cubre Ecuador, así que el paso a banco todavía no existe; solo resta el monto del saldo que se muestra.
- El sdk no tiene lecturas para el comercio, así que la app las arma sin tocarlo (`lib/useCobros.ts`): los cobros son los recibos de la remesa a esa dirección, y el saldo es la cuenta USDC del comercio en devnet (`devnet.json → comercios[].token`) o la suma de cobros en mock. Solo ve los pagos de esta remesa.
- En mock, "Simular pago recibido (demo)" hace de Rosa pagando ese QR. En devnet se espera el pago real: con la mamá en otro navegador o celular escaneando el QR, la pantalla cambia sola.

## Ajustes del jurado (27 nov)

- **Saldo de la mamá:** en todas las pantallas es "para usar" = total − emergencia, lo mismo que revisa el programa. Si un pago no alcanza, Confirmar lo avisa antes y no muestra el botón de pagar. Si es de salud y la reserva cubre el monto, ofrece pagar con emergencia.
- **Emergencia 24 h** (`/mama/emergencia`): elige la farmacia y el monto, y llama a `emergencyPay`. Se ocultaron Efectivo, Pedir a Diego y Ayuda.
- **Salir** en todas las pantallas con pestañas, que lleva a elegir rol. Ahí, solo en mock, está **Reiniciar demo** (`reiniciarMock()`).
- **Rechazo** con el mismo estilo que Pagado: X roja, monto, nombre o "Tienda no registrada" y qué hacer.
- **Mamá:** letra de 18 px como mínimo y montos grandes que no se cortan a 390 px. La comisión dice "menos de un centavo".
- **Repartir** arranca en 0, con el botón "Todo para {bolsillo}" y el atajo "¿Fue todo para…? Sí" en Mis pagos.
- **Hijo:**
  - En escritorio solo se ven las pestañas de arriba.
  - El detalle del recibo ya no muestra el saldo actual.
  - En devnet, "Solo mirar" oculta Recargar y Retirar.
- **Comercio:** arriba se ve "En su cuenta".
- **Mismo logo, botón de Google y "Volver" en todas las partes.**

## Orden de trabajo

A1 Pollar login de prueba · A2 esqueleto · A3 pantallas de la mamá · A4 login real en devnet · A5 Mis pagos y repartir · A6 hijo · A7 comercio.
