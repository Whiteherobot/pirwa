# remesa (nombre provisional)

Remesas con presupuesto en Solana. Quien envía desde el exterior recarga USDC en una bóveda y define bolsillos mensuales (salud, escuela, comida, libre, más una reserva de emergencia). La familia en Ecuador paga con QR en comercios registrados con un toque, y después reparte cada pago en sus bolsillos. Quien envía ve cada recibo al instante.

Proyecto para la Dev3pack Global Hackathon (27–29 nov 2026).

## Estructura

| Carpeta | Qué hay |
|---|---|
| `programs/remesa` | Programa Anchor (Rust) y sus tests |
| `sdk/` | Contrato entre programa y app: `types.ts`, `mock.ts` (simulado) y, más adelante, `client.ts` (devnet) |
| `app/` | App web (Vite + React + TypeScript) |
| `scripts/` | Preparación de devnet: USDC de prueba, comercios, datos de demo |

## Requisitos

- Rust, Solana CLI y Anchor 1.1 (en Windows, dentro de WSL)
- Node 20 o superior y Yarn

## Desarrollo

```bash
# programa
anchor build
cargo test

# sdk simulado
cd sdk && yarn install && yarn test
```

La app arranca con `VITE_USE_MOCK=true` (ver `.env.example`) y funciona sin devnet.

## Program ID (devnet)

Pendiente de deploy.

## Licencia

MIT
