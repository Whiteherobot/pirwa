// Versión simulada del cliente. Sigue las mismas reglas que el programa
// para que la app se pueda construir y probar sin devnet.
// Datos iniciales = los del diseño: recarga 380 (bolsillos 280 + emergencia 100),
// ya se pagaron 12 en farmacia, así que el total es 368.
//
// En el navegador el estado se guarda en localStorage y se comparte entre pestañas:
// lo que paga la mamá en una ventana le aparece al hijo en otra, y recargar la página
// no borra nada. Para volver a los datos iniciales: reiniciarMock().
// En Node (pruebas) vive en memoria, salvo que se le pase un almacén.

import {
  BOLSILLOS,
  Bolsillo,
  Cliente,
  Comercio,
  ErrorRemesa,
  Recibo,
  Remesa,
  Splits,
  usd,
} from "./types";

const HIJO = "Dieg0Hij0NuevaYork1111111111111111111111111";
const MAMA = "Ros4Mam4Cuenca22222222222222222222222222222";
const CLAVE = "remesa:mock:v1";

export const COMERCIOS_DEMO: Comercio[] = [
  { direccion: "Farm4ciaDonBosco333333333333333333333333333", nombre: "Farmacia Don Bosco", categoria: "salud", registrado: true },
  { direccion: "C0ralHipermercados44444444444444444444444444", nombre: "Coral Hipermercados", categoria: "comida", registrado: true },
  { direccion: "Escuel4SanJose5555555555555555555555555555555", nombre: "Escuela San José", categoria: "escuela", registrado: true },
];

/** Lo mínimo de localStorage que usa el mock. */
export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

interface Estado {
  remesa: Remesa;
  comercios: Comercio[];
  recibos: Recibo[];
}

const esperar = (ms = 400) => new Promise((r) => setTimeout(r, ms));
const firmaFalsa = () => "mock" + Math.random().toString(36).slice(2, 12);

function estadoInicial(): Estado {
  return {
    remesa: {
      direccion: "Remes4Demo66666666666666666666666666666666",
      hijo: HIJO,
      beneficiario: MAMA,
      total: usd(368),
      emergencia: usd(100),
      bolsillos: {
        salud: { limite: usd(60), gastado: usd(12) },
        escuela: { limite: usd(80), gastado: 0n },
        comida: { limite: usd(100), gastado: 0n },
        libre: { limite: usd(40), gastado: 0n },
      },
    },
    comercios: COMERCIOS_DEMO.map((c) => ({ ...c })),
    recibos: [
      {
        id: "recibo-1",
        monto: usd(12),
        comercio: COMERCIOS_DEMO[0].direccion,
        fecha: Math.floor(Date.now() / 1000) - 86400,
        estado: "repartido",
        emergencia: false,
        splits: { salud: usd(12) },
        firma: firmaFalsa(),
      },
    ],
  };
}

// JSON no sabe guardar bigint: se guardan como {"$b": "123"}.
const aTexto = (e: Estado) =>
  JSON.stringify(e, (_, v) => (typeof v === "bigint" ? { $b: v.toString() } : v));
const deTexto = (t: string): Estado =>
  JSON.parse(t, (_, v) => (v && typeof v === "object" && typeof v.$b === "string" ? BigInt(v.$b) : v));

function almacenDelNavegador(): Almacen | undefined {
  try {
    const ls = (globalThis as { localStorage?: Almacen }).localStorage;
    if (!ls) return undefined;
    ls.getItem(CLAVE); // puede lanzar en modo privado o con el almacenamiento bloqueado
    return ls;
  } catch {
    return undefined;
  }
}

/** Borra los datos simulados guardados; la próxima lectura vuelve a los del diseño. */
export function reiniciarMock(almacen: Almacen | undefined = almacenDelNavegador()) {
  almacen?.removeItem(CLAVE);
}

export function crearClienteMock(op: { almacen?: Almacen } = {}): Cliente {
  const almacen = op.almacen ?? almacenDelNavegador();
  let estado = estadoInicial();

  /** Trae lo último guardado (puede haberlo cambiado otra pestaña). */
  const leer = () => {
    const t = almacen?.getItem(CLAVE);
    if (t) {
      try {
        estado = deTexto(t);
        return;
      } catch {
        // datos viejos o corruptos: se empieza de nuevo
      }
    }
    if (almacen) estado = estadoInicial();
    guardar();
  };
  const guardar = () => almacen?.setItem(CLAVE, aTexto(estado));
  leer();

  const oyentes = new Set<(r: Recibo) => void>();
  const avisar = (r: Recibo) => oyentes.forEach((cb) => cb({ ...r }));

  // Otra pestaña guardó: avisar de los recibos nuevos o que cambiaron de estado.
  const ventana = globalThis as { addEventListener?: (t: string, f: (e: { key: string | null }) => void) => void };
  ventana.addEventListener?.("storage", (e) => {
    if (e.key !== CLAVE && e.key !== null) return;
    const antes = new Map(estado.recibos.map((r) => [r.id, r.estado]));
    leer();
    for (const r of estado.recibos) if (antes.get(r.id) !== r.estado) avisar(r);
  });

  const comercio = (direccion: string) => estado.comercios.find((c) => c.direccion === direccion);

  const nuevoRecibo = (direccion: string, monto: bigint, emergencia: boolean): Recibo => {
    const r: Recibo = {
      id: `recibo-${estado.recibos.length + 1}`,
      monto,
      comercio: direccion,
      fecha: Math.floor(Date.now() / 1000),
      estado: emergencia ? "repartido" : "por_repartir",
      emergencia,
      splits: emergencia ? { salud: monto } : undefined,
      firma: firmaFalsa(),
    };
    estado.recibos.unshift(r);
    guardar();
    avisar(r);
    return { ...r };
  };

  return {
    async getRemesa() {
      await esperar(150);
      leer();
      return structuredClone(estado.remesa);
    },

    async listRecibos() {
      await esperar(150);
      leer();
      return estado.recibos.map((r) => ({ ...r }));
    },

    onRecibo(cb) {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },

    async getComercio(direccion) {
      await esperar(150);
      leer();
      const c = comercio(direccion);
      return c ? { ...c } : null;
    },

    async fund(monto) {
      await esperar();
      leer();
      estado.remesa.total += monto;
      guardar();
      return firmaFalsa();
    },

    async crearRemesa() {
      // En el mock la remesa de la demo ya existe.
      await esperar();
      return firmaFalsa();
    },

    async setBolsillo(b, limite) {
      await esperar();
      leer();
      estado.remesa.bolsillos[b].limite = limite;
      guardar();
      return firmaFalsa();
    },

    async withdraw(monto) {
      await esperar();
      leer();
      const { remesa } = estado;
      if (remesa.total - remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No hay saldo suficiente para retirar.");
      remesa.total -= monto;
      guardar();
      return firmaFalsa();
    },

    async pay(direccion, monto) {
      await esperar();
      leer();
      const { remesa } = estado;
      if (!comercio(direccion)?.registrado)
        throw new ErrorRemesa("comercio_no_registrado", "Este comercio no está registrado. No se le cobró nada.");
      if (remesa.total - remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No alcanza el saldo. No se le cobró nada.");
      remesa.total -= monto;
      return nuevoRecibo(direccion, monto, false);
    },

    async reclassify(reciboId, splits: Splits, facturaHash) {
      await esperar();
      leer();
      const r = estado.recibos.find((x) => x.id === reciboId);
      if (!r) throw new Error("Recibo no encontrado");
      if (r.estado === "repartido")
        throw new ErrorRemesa("recibo_ya_repartido", "Este pago ya fue repartido.");
      const suma = Object.values(splits).reduce((a, b) => a + (b ?? 0n), 0n);
      if (suma !== r.monto)
        throw new ErrorRemesa("suma_no_cuadra", "La suma de los bolsillos no es igual al pago.");

      // Lo que no cabe en un bolsillo se pasa a Libre.
      const { bolsillos } = estado.remesa;
      const final: Splits = {};
      let exceso = 0n;
      for (const b of BOLSILLOS) {
        const parte = splits[b] ?? 0n;
        if (!parte) continue;
        const e = bolsillos[b];
        const cabe = b === "libre" ? parte : minimo(parte, maximo(e.limite - e.gastado, 0n));
        e.gastado += cabe;
        if (cabe) final[b] = cabe;
        exceso += parte - cabe;
      }
      if (exceso) {
        bolsillos.libre.gastado += exceso;
        final.libre = (final.libre ?? 0n) + exceso;
      }
      r.estado = "repartido";
      r.splits = final;
      r.facturaHash = facturaHash;
      guardar();
      avisar(r);
      return firmaFalsa();
    },

    async emergencyPay(direccion, monto) {
      await esperar();
      leer();
      const { remesa } = estado;
      const c = comercio(direccion);
      if (!c?.registrado)
        throw new ErrorRemesa("comercio_no_registrado", "Este comercio no está registrado. No se le cobró nada.");
      if (c.categoria !== "salud")
        throw new ErrorRemesa("emergencia_solo_salud", "La emergencia solo sirve para salud.");
      if (remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No alcanza la reserva de emergencia.");
      remesa.emergencia -= monto;
      remesa.total -= monto;
      return nuevoRecibo(direccion, monto, true);
    },

    async registerMerchant(nombre, categoria: Bolsillo) {
      await esperar();
      leer();
      const direccion = "Comerci0" + Math.random().toString(36).slice(2).padEnd(36, "0");
      estado.comercios.push({ direccion, nombre, categoria, registrado: true });
      guardar();
      return firmaFalsa();
    },
  };
}

const minimo = (a: bigint, b: bigint) => (a < b ? a : b);
const maximo = (a: bigint, b: bigint) => (a > b ? a : b);
