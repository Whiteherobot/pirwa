// Contrato entre el programa y la app.
// Si cambias algo aquí, avisa al otro antes.
//
// Montos: micro-USDC en bigint (6 decimales). $5,20 = 5_200_000n
// Fechas: segundos unix.

export type Bolsillo = "salud" | "escuela" | "comida" | "libre";

export const BOLSILLOS: Bolsillo[] = ["salud", "escuela", "comida", "libre"];

export type Splits = Partial<Record<Bolsillo, bigint>>;

export interface EstadoBolsillo {
  limite: bigint; // límite del mes
  gastado: bigint; // gastado en el mes
}

export interface Remesa {
  direccion: string;
  hijo: string; // quien envía
  beneficiario: string; // la mamá
  total: bigint; // saldo completo de la bóveda (incluye la emergencia)
  emergencia: bigint; // parte reservada del total, solo salud. Disponible para pagar = total - emergencia
  bolsillos: Record<Bolsillo, EstadoBolsillo>;
}

export interface Comercio {
  direccion: string;
  nombre: string;
  categoria: Bolsillo; // categoría sugerida al repartir
  registrado: boolean;
}

export type EstadoRecibo = "por_repartir" | "repartido";

export interface Recibo {
  id: string;
  monto: bigint;
  comercio: string; // dirección del comercio
  fecha: number;
  estado: EstadoRecibo;
  emergencia: boolean;
  splits?: Splits;
  facturaHash?: string; // sha256 en hex de la foto de la factura
  firma?: string; // firma de la transacción, para el explorador
}

// Lo mínimo que necesitamos de una billetera (Pollar o Phantom).
export interface Billetera {
  publicKey: string;
  signTransaction<T>(tx: T): Promise<T>;
}

export interface Cliente {
  // lectura
  getRemesa(): Promise<Remesa>;
  listRecibos(): Promise<Recibo[]>;
  onRecibo(cb: (r: Recibo) => void): () => void; // devuelve la función para desuscribirse
  getComercio(direccion: string): Promise<Comercio | null>;

  // hijo
  /** Crea la remesa y su bóveda (una vez por par hijo ↔ beneficiario). */
  crearRemesa(limites: Record<Bolsillo, bigint>, emergencia: bigint): Promise<string>;
  fund(monto: bigint): Promise<string>; // devuelve la firma de la tx
  setBolsillo(b: Bolsillo, limite: bigint): Promise<string>;
  withdraw(monto: bigint): Promise<string>;

  // mamá
  pay(comercio: string, monto: bigint): Promise<Recibo>;
  reclassify(reciboId: string, splits: Splits, facturaHash?: string): Promise<string>;
  emergencyPay(comercio: string, monto: bigint): Promise<Recibo>;

  // comercio
  registerMerchant(nombre: string, categoria: Bolsillo): Promise<string>;
}

// Errores que la app debe mostrar con un mensaje claro.
export type CodigoError =
  | "comercio_no_registrado"
  | "saldo_insuficiente"
  | "suma_no_cuadra"
  | "recibo_ya_repartido"
  | "emergencia_solo_salud";

export class ErrorRemesa extends Error {
  constructor(
    public codigo: CodigoError,
    mensaje: string,
    /** Firma de la transacción rechazada, si el rechazo quedó en la red (para el explorador). */
    public firma?: string,
    /** Código del error tal como lo devuelve el programa, p. ej. "SaldoInsuficiente". */
    public codigoPrograma?: string,
  ) {
    super(mensaje);
  }
}

// Utilidades de montos
export const usd = (n: number): bigint => BigInt(Math.round(n * 1_000_000));
export const aDolares = (m: bigint): number => Number(m) / 1_000_000;
