// Datos de demo según el modo: en mock, los comercios del mock; en devnet, los de devnet.json.

import { COMERCIOS_DEMO, DEVNET, usd, type Bolsillo } from "@sdk";
import { USAR_MOCK } from "./sesion";
import type { Cobro } from "./qr";

export interface ComercioDemo {
  nombre: string;
  categoria: Bolsillo;
  wallet: string;
}

export const COMERCIOS: ComercioDemo[] = USAR_MOCK
  ? COMERCIOS_DEMO.map((c) => ({ nombre: c.nombre, categoria: c.categoria, wallet: c.direccion }))
  : DEVNET.comercios.map((c) => ({ nombre: c.nombre, categoria: c.categoria as Bolsillo, wallet: c.wallet }));

const farmacia = COMERCIOS.find((c) => c.categoria === "salud")!;
const coral = COMERCIOS.find((c) => c.categoria === "comida")!;

/** Escaneos simulados para la demo (botón "Simular escaneo"). */
export const ESCANEOS_DEMO: { texto: string; cobro: Cobro }[] = [
  { texto: `${coral.nombre} · $5,20`, cobro: { comercio: coral.wallet, monto: usd(5.2) } },
  { texto: `${farmacia.nombre} · $12,00`, cobro: { comercio: farmacia.wallet, monto: usd(12) } },
  { texto: `${farmacia.nombre} · $300,00 (no alcanza)`, cobro: { comercio: farmacia.wallet, monto: usd(300) } },
  { texto: "Tienda no registrada · $3,00", cobro: { comercio: DEVNET.tiendaNoRegistrada.wallet, monto: usd(3) } },
];

export const FARMACIA_CERCA = farmacia;

/** El comercio con el que entra el rol "comercio" en la demo (la farmacia). En devnet
 *  trae también su cuenta de USDC para leer el saldo. */
export const MI_COMERCIO = {
  ...farmacia,
  token: USAR_MOCK ? null : (DEVNET.comercios.find((c) => c.wallet === farmacia.wallet)?.token ?? null),
};
