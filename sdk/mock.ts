// Versión simulada del cliente, en memoria. Sigue las mismas reglas que el programa
// para que la app se pueda construir y probar sin devnet.
// Datos iniciales = los del diseño: recarga 380 (bolsillos 280 + emergencia 100),
// ya se pagaron 12 en farmacia, así que el total es 368.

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

export const COMERCIOS_DEMO: Comercio[] = [
  { direccion: "Farm4ciaDonBosco333333333333333333333333333", nombre: "Farmacia Don Bosco", categoria: "salud", registrado: true },
  { direccion: "C0ralHipermercados44444444444444444444444444", nombre: "Coral Hipermercados", categoria: "comida", registrado: true },
  { direccion: "Escuel4SanJose5555555555555555555555555555555", nombre: "Escuela San José", categoria: "escuela", registrado: true },
];

const esperar = (ms = 400) => new Promise((r) => setTimeout(r, ms));
const firmaFalsa = () => "mock" + Math.random().toString(36).slice(2, 12);

export function crearClienteMock(): Cliente {
  const remesa: Remesa = {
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
  };
  const comercios = new Map(COMERCIOS_DEMO.map((c) => [c.direccion, { ...c }]));
  const recibos: Recibo[] = [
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
  ];
  const oyentes = new Set<(r: Recibo) => void>();
  const avisar = (r: Recibo) => oyentes.forEach((cb) => cb({ ...r }));

  const nuevoRecibo = (comercio: string, monto: bigint, emergencia: boolean): Recibo => {
    const r: Recibo = {
      id: `recibo-${recibos.length + 1}`,
      monto,
      comercio,
      fecha: Math.floor(Date.now() / 1000),
      estado: emergencia ? "repartido" : "por_repartir",
      emergencia,
      splits: emergencia ? { salud: monto } : undefined,
      firma: firmaFalsa(),
    };
    recibos.unshift(r);
    avisar(r);
    return { ...r };
  };

  return {
    async getRemesa() {
      await esperar(150);
      return structuredClone(remesa);
    },

    async listRecibos() {
      await esperar(150);
      return recibos.map((r) => ({ ...r }));
    },

    onRecibo(cb) {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },

    async getComercio(direccion) {
      await esperar(150);
      const c = comercios.get(direccion);
      return c ? { ...c } : null;
    },

    async fund(monto) {
      await esperar();
      remesa.total += monto;
      return firmaFalsa();
    },

    async setBolsillo(b, limite) {
      await esperar();
      remesa.bolsillos[b].limite = limite;
      return firmaFalsa();
    },

    async withdraw(monto) {
      await esperar();
      if (remesa.total - remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No hay saldo suficiente para retirar.");
      remesa.total -= monto;
      return firmaFalsa();
    },

    async pay(comercio, monto) {
      await esperar();
      const c = comercios.get(comercio);
      if (!c?.registrado)
        throw new ErrorRemesa("comercio_no_registrado", "Este comercio no está registrado. No se le cobró nada.");
      if (remesa.total - remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No alcanza el saldo. No se le cobró nada.");
      remesa.total -= monto;
      return nuevoRecibo(comercio, monto, false);
    },

    async reclassify(reciboId, splits: Splits, facturaHash) {
      await esperar();
      const r = recibos.find((x) => x.id === reciboId);
      if (!r) throw new Error("Recibo no encontrado");
      if (r.estado === "repartido")
        throw new ErrorRemesa("recibo_ya_repartido", "Este pago ya fue repartido.");
      const suma = Object.values(splits).reduce((a, b) => a + (b ?? 0n), 0n);
      if (suma !== r.monto)
        throw new ErrorRemesa("suma_no_cuadra", "La suma de los bolsillos no es igual al pago.");

      // Lo que no cabe en un bolsillo se pasa a Libre.
      const final: Splits = {};
      let exceso = 0n;
      for (const b of BOLSILLOS) {
        const parte = splits[b] ?? 0n;
        if (!parte) continue;
        const estado = remesa.bolsillos[b];
        const cabe = b === "libre" ? parte : minimo(parte, maximo(estado.limite - estado.gastado, 0n));
        estado.gastado += cabe;
        if (cabe) final[b] = cabe;
        exceso += parte - cabe;
      }
      if (exceso) {
        remesa.bolsillos.libre.gastado += exceso;
        final.libre = (final.libre ?? 0n) + exceso;
      }
      r.estado = "repartido";
      r.splits = final;
      r.facturaHash = facturaHash;
      avisar(r);
      return firmaFalsa();
    },

    async emergencyPay(comercio, monto) {
      await esperar();
      const c = comercios.get(comercio);
      if (!c?.registrado)
        throw new ErrorRemesa("comercio_no_registrado", "Este comercio no está registrado. No se le cobró nada.");
      if (c.categoria !== "salud")
        throw new ErrorRemesa("emergencia_solo_salud", "La emergencia solo sirve para salud.");
      if (remesa.emergencia < monto)
        throw new ErrorRemesa("saldo_insuficiente", "No alcanza la reserva de emergencia.");
      remesa.emergencia -= monto;
      remesa.total -= monto;
      return nuevoRecibo(comercio, monto, true);
    },

    async registerMerchant(nombre, categoria: Bolsillo) {
      await esperar();
      const direccion = "Comerci0" + Math.random().toString(36).slice(2).padEnd(36, "0");
      comercios.set(direccion, { direccion, nombre, categoria, registrado: true });
      return firmaFalsa();
    },
  };
}

const minimo = (a: bigint, b: bigint) => (a < b ? a : b);
const maximo = (a: bigint, b: bigint) => (a > b ? a : b);
