// Formato para mostrar. Los montos viajan siempre en micro-USDC (bigint);
// solo aquí se convierten a texto.

// Sin importar @sdk a propósito: así este archivo (y qr.ts) se puede probar en Node.
const aDolares = (m: bigint) => Number(m) / 1_000_000;

const conCentavos = new Intl.NumberFormat("es-EC", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const sinCentavos = new Intl.NumberFormat("es-EC", {
  maximumFractionDigits: 0,
  useGrouping: "always",
});

/** $1.240,50 · con `corto`, los enteros van sin centavos: $48 */
export function dinero(m: bigint, opciones: { corto?: boolean; signo?: boolean } = {}): string {
  const negativo = m < 0n;
  const abs = negativo ? -m : m;
  const n = aDolares(abs);
  const entero = abs % 1_000_000n === 0n;
  const texto = opciones.corto && entero ? sinCentavos.format(n) : conCentavos.format(n);
  const signo = negativo ? "−" : opciones.signo ? "+" : "";
  return `${signo}$${texto}`;
}

/** 7xQ2…k9Fd: direcciones y firmas siempre recortadas */
export const recortar = (s: string, n = 4) => (s.length <= n * 2 + 1 ? s : `${s.slice(0, n)}…${s.slice(-n)}`);

/** Lee un monto escrito por la persona ("5,20" o "5.20") y lo pasa a micro-USDC. */
export function leerMonto(texto: string): bigint | null {
  const limpio = texto.trim().replace(/\s|\$/g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(limpio)) return null;
  const [ent, dec = ""] = limpio.split(".");
  return BigInt(ent) * 1_000_000n + BigInt(dec.padEnd(6, "0"));
}

const fechaCorta = new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short" });
const hora = new Intl.DateTimeFormat("es-EC", { hour: "2-digit", minute: "2-digit", hour12: false });

/** "Hoy 17:10", "Ayer 09:30" o "25 nov" (fecha en segundos unix). */
export function cuando(segundos: number): string {
  const d = new Date(segundos * 1000);
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  const mismoDia = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (mismoDia(d, hoy)) return `Hoy ${hora.format(d)}`;
  if (mismoDia(d, ayer)) return `Ayer ${hora.format(d)}`;
  return fechaCorta.format(d);
}
