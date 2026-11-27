import { test } from "node:test";
import assert from "node:assert/strict";
import { montoEnPalabras } from "./voz";

const usd = (n: number) => BigInt(Math.round(n * 1_000_000));

test("montos en palabras para la voz", () => {
  const casos: [number, string][] = [
    [5.2, "cinco dólares con veinte centavos"],
    [12, "doce dólares"],
    [1, "un dólar"],
    [0.01, "un centavo"],
    [0.5, "cincuenta centavos"],
    [21, "veintiún dólares"],
    [31.01, "treinta y un dólares con un centavo"],
    [100, "cien dólares"],
    [262.8, "doscientos sesenta y dos dólares con ochenta centavos"],
    [368, "trescientos sesenta y ocho dólares"],
    [1000, "mil dólares"],
    [21500, "veintiún mil quinientos dólares"],
  ];
  for (const [n, esperado] of casos) assert.equal(montoEnPalabras(usd(n)), esperado, String(n));
});
