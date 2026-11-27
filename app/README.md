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

## Orden de trabajo

A1 Pollar login de prueba · A2 esqueleto · A3 pantallas de la mamá · A4 login real en devnet · A5 Mis pagos y repartir · A6 hijo · A7 comercio.
