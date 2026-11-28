# Pirwa

**Remittances with a budget, on Solana.** Send $380 to your mom in Cuenca and see where every cent went. She pays with a QR in one tap. You see the receipt live, verified on Solana.

**[Live demo](https://remesa-omega.vercel.app)** · **[Guided demo (sender | family side by side)](https://remesa-omega.vercel.app/demo)** · **[Video (1:58)](https://remesa-omega.vercel.app/landing/pirwa-final.mp4)** · **Program:** [`DvBi…H9BL` on devnet](https://explorer.solana.com/address/DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL?cluster=devnet)

> Built for the Dev3pack Global Hackathon (Nov 27–29, 2026) by a team from Cuenca, Ecuador.

<p>
  <img src="docs/img/entrada.png" alt="Landing page" width="260">
  <img src="docs/img/recargar-google.png" alt="Top up with Google (Pollar)" width="260">
</p>
<img src="docs/img/demo.png" alt="Guided demo: Diego in New York and Rosa in Cuenca, side by side" width="800">
<img src="docs/img/hijo-recibos.png" alt="Diego sees every receipt live, verified on Solana" width="800">

## What is Pirwa

**For the family (Rosa, in Cuenca):** a phone app with big buttons and a voice. She scans the store's QR, taps once and hears *"Listo, pagó doce dólares en Farmacia Don Bosco"*. Nobody has to approve her purchases. She never sees the words "USDC", "wallet" or "signature".

**For the sender (Diego, in New York):** he tops up once (with a wallet or just his Google account via Pollar), sets monthly budgets (Health, School, Food, Free, plus an emergency reserve), and gets every receipt live. Control comes from transparency and budgets, not from permission for each purchase.

**Under the hood:** an Anchor program on Solana devnet holds the money in a vault owned by a PDA. The program, not our app, enforces the rules: the store must be registered, payments can't touch the emergency reserve, emergencies only at health stores, the sender can never withdraw the reserve. Every payment and every rejection is a real transaction with a link to the explorer.

## Why Ecuador, why us

- **Remittances are huge and growing.** Ecuador received a record **USD 7,729 million** in remittances in 2025, 18.2% more than in 2024, across 22.3 million transfers (Banco Central del Ecuador, reported in [El Comercio](https://www.elcomercio.com/actualidad/negocios/ecuador-marca-record-historico-remesas-en-2025-consolida-su-peso-economia/) and [Portafolio](https://www.portafolio.co/economia/ecuador-registro-en-2025-nuevo-record-en-remesas-recibidas-con-7-729-millones-de-dolares-491288)).
- **Ecuador is dollarized** (since 2000). USDC is the same money families already use: no exchange rate, no conversion, no volatility.
- **The sender is blind.** Whoever sends money from New York or Madrid pays fees and has no idea what it was spent on. Tools that "control" spending make a parent ask for approval at the checkout, which is slow and humiliating.
- **We are from Cuenca.** Rosa and Diego are families we know: a parent at home, a son or daughter abroad, and money that crosses every month.

## Live on devnet

| What | Link |
|---|---|
| Program | [`DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL`](https://explorer.solana.com/address/DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL?cluster=devnet) |
| Demo remesa (Diego → Rosa) | [`6rtNU1eV…NZAG`](https://explorer.solana.com/address/6rtNU1eV8aioU75rKhGNkJxUzgwydj5NtGFZohq1NZAG?cluster=devnet) |
| Vault (ATA of the remesa) | [`kiHBEXJ6…Jupf`](https://explorer.solana.com/address/kiHBEXJ63W6LgSRQE5KVpYj8FNi1nnkqcLQpWSYJupf?cluster=devnet) |
| Test USDC mint (6 decimals) | [`Cpubacg4…7Vtcz`](https://explorer.solana.com/address/Cpubacg4MnBiWsDXFN6woF8zcoz1gtU1WHk7eCQ7Vtcz?cluster=devnet) |
| `fund` · Diego tops up $380 | [`4cPj5JFW…`](https://explorer.solana.com/tx/4cPj5JFWbMt7EF8ZbQsTNVBfxiBuM4Mk71eeUjXSZ2V3zSC9gxX7jMcQV3RAxyvpufe6iQT4xMA2432Bpy4gZuDu?cluster=devnet) |
| Top up with Google (Pollar) · $10 straight into the vault | [`2FRb6VC7…`](https://explorer.solana.com/tx/2FRb6VC7aF4KfQiFUF32BN4GuXayxLMEYVqeJvoSkNQrsYQTiC9nND5QaZdt24UDJzV5gYuKzGhw9WTn4d1aeFtg?cluster=devnet) |
| `pay` · Rosa pays $5.20 at Coral with a QR | [`oggQo4aT…`](https://explorer.solana.com/tx/oggQo4aTfgvWd8RzgenvH9UN8htQ2HmAhk42fWWsEbBcisAcuXXSEPVjXb8UsMURz591v6S39ZyH9xsvA2PVnev?cluster=devnet) |
| `reclassify` · Rosa splits it into Food | [`3AmLD6Cx…`](https://explorer.solana.com/tx/3AmLD6CxuWBzoHNsWD84kSadrd4PmVe5ypFr4DJkKqVZLG34Q29wnLcP1UK1VF5YzujCe3FLpjxxT7K22nSFMhPF?cluster=devnet) |
| `pay` **rejected** · unregistered store (`AccountNotInitialized`) | [`46Ks61we…`](https://explorer.solana.com/tx/46Ks61weaEJGqDKeGUB9ADPyyi15GxiunEsSuBRqP1ae7biCnt9bZ9bmatqoF3NGoQd7xjEomKU1wVfJUwxzidRo?cluster=devnet) |
| `emergency_pay` · $10 at the pharmacy, from the reserve | [`4w61A3ru…`](https://explorer.solana.com/tx/4w61A3ruqNj2amx94XvNkUF9p4WhaEYGTHMsu3GFgWpUEGyRhxpZxUGPsv5QNsSMLBTYjxLAnandDQiP2QpSPKNZ?cluster=devnet) |

All of these were made from the live app, except `fund` (setup script).

## How it works

1. **Diego tops up USDC** into the vault and sets monthly **budgets once**: Health $60, School $80, Food $100, Free $40, plus a separate **$100 emergency reserve**. He can top up from his wallet (`fund`), with his Google account through Pollar, or from an exchange by pasting the remesa address.
2. **At the checkout, Rosa scans the store's QR and taps Pay.** The program only checks that the store is registered and that the balance covers it. One tap, no approval.
3. **Diego sees the receipt instantly**, marked *to be split*, with a "Verified on Solana" seal that opens the transaction.
4. **At home, Rosa splits the payment into budgets** (e.g. a $5.20 supermarket ticket = School 2.50 + Health 1.20 + Food 1.50), optionally attaching a photo hash of the invoice. Anything that doesn't fit a budget goes to *Free*, and Diego can see it.
5. **Health emergencies** can be paid 24/7 from the reserve, only at health stores. Diego gets the receipt as a notice; he doesn't need to approve it.
6. **Diego can withdraw** unused balance at any time, but never the emergency reserve.
7. **Rejections are on-chain too.** If Rosa tries to pay an unregistered store, the program rejects it and the failed transaction is shown with its error code (`AccountNotInitialized`). Nobody has to trust our app.

### Top up with Google (Pollar)

Diego doesn't need to know what a wallet is. In **Recargar → Google**, he signs in with Google through [Pollar](https://pollar.xyz), gets an embedded Solana wallet with no seed phrase, and tops up in one step.

How it fits: Pollar's Solana wallet can send SPL payments (`sendPayment`), but it can't call our program. So we made the **vault the associated token account (ATA) of the remesa PDA**. Paying the remesa address with any wallet (Pollar, Phantom, an exchange) lands directly in the vault, and the program counts it like any top-up, because the balance is read from the vault itself. Before that change, Pollar derived an ATA for the old PDA vault and the money landed next to it. We found this on devnet, changed the program and added a test for it (`deposito_directo_a_la_remesa_cuenta_como_recarga`).

Code: [`app/src/wallet/pollar.tsx`](app/src/wallet/pollar.tsx) and the `RecargaPollar` tab in [`app/src/pantallas/hijo/Acciones.tsx`](app/src/pantallas/hijo/Acciones.tsx). Pollar runs in Test mode, which uses Solana devnet.

### Accounts with email and password (no seed phrase)

Diego and Rosa sign up with an email and a password. Each account gets its own Solana keypair, created on the server and stored encrypted (AES-256-GCM) in Postgres (Neon); passwords are hashed with scrypt and the session is an httpOnly signed cookie. The app builds every transaction with the same `sdk/` and asks `/api/firmar` to sign it, and **the server only signs instructions of our program** (plus ComputeBudget): anything else, like a plain SOL transfer, is refused.

Diego invites Rosa with a QR code or a link (`/i/<code>`). When she accepts, Diego's app creates the remesa on-chain and tops it up, and both sides see their real names. On devnet, a separate faucet wallet (never the program's upgrade authority) gives each new account test SOL for fees and, for the sender, test USDC. Phantom and a local devnet test wallet still work for the demo without an account.

This is custodial on purpose for the hackathon, so a 60-year-old can pay without a seed phrase. In production the keys would move to an MPC or embedded-wallet provider.

### Voice for the family member (ElevenLabs)

Rosa is an older user, so the app reads each payment out loud with **ElevenLabs text-to-speech** (`eleven_flash_v2_5`, Spanish): before paying (*"Va a pagar cinco dólares con veinte centavos en Coral Hipermercados…"*), after paying (how much is left, or how much is left of the emergency reserve) and when a payment is rejected (why, and what to do). Amounts are spoken in words, not digits.

The API key never reaches the browser: the app calls `/api/tts`, a Vercel serverless function (`api/tts.ts`) that calls ElevenLabs with `ELEVENLABS_API_KEY`. In local development, the Vite dev server serves the same endpoint. If the voice service is unavailable, the app falls back to the browser's built-in voice, so the flow never goes silent.

## On-chain program

Anchor 1.1 program, deployed on **devnet**: `DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL`.

```mermaid
flowchart LR
  D["Diego · sender"] -- "initialize_remesa · fund · set_bolsillo · withdraw" --> R
  P["Pollar wallet · Google login"] -- "SPL transfer to the remesa address" --> V
  R["Remesa PDA<br/>['remesa', sender, beneficiary]"] -- "authority" --> V["Vault<br/>ATA(remesa, USDC)"]
  M["Rosa · beneficiary"] -- "pay · emergency_pay · reclassify" --> R
  C["Comercio PDA<br/>['comercio', store wallet]"] -. "registered? category" .-> R
  V -- "transfer_checked signed by the remesa PDA" --> S["Store token account"]
  R -- "creates" --> Rc["Recibo PDA<br/>['recibo', remesa, n]"]
```

### Accounts

| Account | Address | Holds |
|---|---|---|
| `Remesa` | PDA `["remesa", sender, beneficiary]` | sender, beneficiary, mint, 4 budgets (limit, spent), emergency reserve, receipt counter |
| Vault | ATA of the `Remesa` PDA for the mint | the USDC; only the program can move it out, signing as the `Remesa` PDA |
| `Comercio` | PDA `["comercio", wallet]` | store wallet, name, suggested budget, registered flag |
| `Recibo` | PDA `["recibo", remesa, n]` | amount, store, date, state (`PorRepartir` / `Repartido`), split per budget, invoice hash, emergency flag |

### Instructions

| Instruction | Who signs | What it enforces |
|---|---|---|
| `initialize_remesa(limits, emergency)` | sender | creates the remesa and its vault |
| `fund(amount)` | sender | USDC into the vault (a plain transfer to the remesa's ATA counts the same) |
| `register_merchant(name, category)` | store | registers the store (open for the hackathon; a curated registry in production) |
| `pay(amount)` | beneficiary | store registered · amount ≤ vault − emergency reserve → pays the store, creates a receipt *to be split* |
| `reclassify(splits, invoice_hash)` | beneficiary | split sums exactly to the payment · not split twice · overflow of a budget goes to *Free* |
| `emergency_pay(amount)` | beneficiary | health stores only · amount ≤ reserve · does not count against the Health budget |
| `set_bolsillo(category, limit)` | sender | changes a monthly limit |
| `withdraw(amount)` | sender | never touches the emergency reserve |

The fee payer of `pay` is a separate signer, so a sponsor can cover rent and fees for the family member.

### Tests

**20 tests** with [LiteSVM](https://github.com/LiteSVM/litesvm) in `programs/remesa/tests`. Run them with `anchor build && cargo test`.

- **Payment:** top-up reaches the vault · a direct transfer to the remesa counts as a top-up and can be spent · payment leaves a receipt to be split · unregistered store fails · the reserve can't be spent with `pay` · only the beneficiary can pay · invalid category fails
- **Split:** the supermarket example · overflow goes to *Free* · sum that doesn't match fails · can't split twice · only the beneficiary splits · only the sender changes limits
- **Emergency and withdraw:** emergency uses the reserve · health only · capped at the reserve · sender withdraws available balance · reserve can't be withdrawn · only the sender withdraws

## Repository

| Folder | What's inside |
|---|---|
| `programs/remesa` | Anchor program and tests |
| `sdk/` | The contract between program and app: `types.ts`, a mock client (`mock.ts`) with the same rules, the real devnet client (`client.ts`), the IDL and `devnet.json` with demo addresses |
| `scripts/` | Devnet setup, test USDC faucet, end-to-end test |
| `app/` | Web app (Vite + React + TypeScript): Phantom or a devnet test wallet to sign, Pollar for Google top-ups |
| `api/` | Vercel functions: accounts (`/api/cuenta/*`), invitations (`/api/encargo/*`), server-side signing restricted to our program (`/api/firmar`) and ElevenLabs text-to-speech (`/api/tts`) |

The app talks only to `sdk/`, so it was built against the mock first and switched to devnet without changing screens.

## Run it

Requirements: Rust, Solana CLI, Anchor 1.1 (on Windows, inside WSL), Node 20+ and Yarn.

```bash
# program
anchor build
cargo test                         # 20 tests

# TypeScript (sdk + scripts)
yarn install
yarn test:sdk                      # mock client tests

# devnet
anchor deploy                      # Anchor.toml points to devnet
yarn devnet:setup                  # test USDC, stores, demo remesa → sdk/devnet.json
BENEFICIARIO=<wallet> yarn devnet:setup   # the family member signs from their own wallet
yarn demo:reset                    # fresh remesa (new sender wallet)
yarn devnet:usdc <wallet> <amount> # test USDC for any wallet (e.g. a Pollar wallet)

# app
cd app && npm install && npm run dev
```

The app reads `VITE_USE_MOCK` (see `.env.example`): `true` runs without devnet. Add `?demo` to any URL to show the "simulate scan" shortcut on devnet. For the voice, put `ELEVENLABS_API_KEY` (and optionally `ELEVENLABS_VOICE_ID`, see `yarn voces`) in `app/.env.local`; for Google top-ups, `VITE_POLLAR_KEY` (a Pollar Test mode publishable key). On Vercel, the same variables go in the project settings. Accounts need `DATABASE_URL` (Postgres), `SESION_SECRET` and `CLAVES_SECRET` (base64, 32 bytes each) and `GRIFO_SECRET` (the devnet faucet keypair, see `scripts/crear-grifo.ts`).

## Built during the hackathon

Everything in this repository was written during the hackathon, starting with the first commit on Nov 27, 2026 at 10:30 (Ecuador). No previous code was reused. Libraries and the Anchor template are open source.

## What's next

- Mainnet with real USDC and a curated store registry
- Cash-out to local bank accounts for stores (an off-ramp that supports Ecuador)
- Fiat on-ramp for the sender through Pollar ramps
- Several senders funding the same vault (siblings): any wallet can already pay the remesa address
- Recurring top-ups and automatic monthly reset of budgets
- Receipts that keep the category private

## Team

- [@Whiteherobot](https://github.com/Whiteherobot) — on-chain program, sdk, devnet
- [@KAndresMR](https://github.com/KAndresMR) — web app and wallet

## License

[MIT](LICENSE)
