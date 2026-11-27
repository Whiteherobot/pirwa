// Datos de demo según el modo: en mock, los comercios del mock; en devnet, los de devnet.json.

import { COMERCIOS_DEMO, DEVNET, usd, type Bolsillo } from "@sdk";
import { USAR_MOCK } from "./sesion";

const CLAVE_DEMO = "encargo:demo";
function leerModoDemo(): boolean {
  try {
    const q = new URLSearchParams(location.search).get("demo");
    if (q === "0") localStorage.removeItem(CLAVE_DEMO);
    else if (q !== null) localStorage.setItem(CLAVE_DEMO, "1");
    return USAR_MOCK || localStorage.getItem(CLAVE_DEMO) === "1";
  } catch {
    return USAR_MOCK;
  }
}
/** Atajos de demo ("Simular escaneo"): con datos de prueba siempre; en devnet solo si
 *  se abrió la app con ?demo (queda guardado en el navegador; ?demo=0 lo quita). */
export const MODO_DEMO = leerModoDemo();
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
