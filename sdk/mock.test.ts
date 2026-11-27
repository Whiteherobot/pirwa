import { test } from "node:test";
import assert from "node:assert/strict";
import { crearClienteMock, COMERCIOS_DEMO, reiniciarMock } from "./mock";
import { ErrorRemesa, usd } from "./types";

const [farmacia, coral] = COMERCIOS_DEMO;

test("pagar descuenta del total y deja el recibo por repartir", async () => {
  const c = crearClienteMock();
  const r = await c.pay(coral.direccion, usd(5.2));
  assert.equal(r.estado, "por_repartir");
  assert.equal((await c.getRemesa()).total, usd(362.8));
});

test("comercio no registrado falla", async () => {
  const c = crearClienteMock();
  await assert.rejects(c.pay("NoExiste", usd(1)), (e: ErrorRemesa) => e.codigo === "comercio_no_registrado");
});

test("repartir: la suma tiene que cuadrar", async () => {
  const c = crearClienteMock();
  const r = await c.pay(coral.direccion, usd(5.2));
  await assert.rejects(c.reclassify(r.id, { comida: usd(5) }), (e: ErrorRemesa) => e.codigo === "suma_no_cuadra");
});

test("repartir: el exceso de un bolsillo va a Libre", async () => {
  const c = crearClienteMock();
  const r = await c.pay(farmacia.direccion, usd(50)); // a salud le quedan 48
  await c.reclassify(r.id, { salud: usd(50) });
  const rem = await c.getRemesa();
  assert.equal(rem.bolsillos.salud.gastado, usd(60));
  assert.equal(rem.bolsillos.libre.gastado, usd(2));
});

test("el hijo recibe el recibo en vivo", async () => {
  const c = crearClienteMock();
  let visto = "";
  c.onRecibo((r) => (visto = r.id));
  const r = await c.pay(coral.direccion, usd(5.2));
  assert.equal(visto, r.id);
});

// Almacén en memoria que hace de localStorage compartido entre "pestañas".
function almacenFalso() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

test("con almacén: lo que paga una pestaña lo ve la otra", async () => {
  const almacen = almacenFalso();
  const mama = crearClienteMock({ almacen });
  const hijo = crearClienteMock({ almacen });
  const r = await mama.pay(coral.direccion, usd(5.2));
  const recibos = await hijo.listRecibos();
  assert.equal(recibos[0].id, r.id);
  assert.equal((await hijo.getRemesa()).total, usd(362.8));
});

test("con almacén: recargar la página no borra nada y reiniciarMock vuelve al inicio", async () => {
  const almacen = almacenFalso();
  const r = await crearClienteMock({ almacen }).pay(coral.direccion, usd(5.2));
  await crearClienteMock({ almacen }).reclassify(r.id, { comida: usd(5.2) });
  const despues = crearClienteMock({ almacen }); // "F5"
  assert.equal((await despues.getRemesa()).bolsillos.comida.gastado, usd(5.2));
  reiniciarMock(almacen);
  assert.equal((await crearClienteMock({ almacen }).getRemesa()).total, usd(368));
});

test("emergencia solo en salud", async () => {
  const c = crearClienteMock();
  await assert.rejects(c.emergencyPay(coral.direccion, usd(5)), (e: ErrorRemesa) => e.codigo === "emergencia_solo_salud");
  const r = await c.emergencyPay(farmacia.direccion, usd(20));
  assert.equal(r.emergencia, true);
  assert.equal((await c.getRemesa()).emergencia, usd(80));
});
