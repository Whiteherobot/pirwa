# remesa

**Remittances with a budget, on Solana.** Send money home and decide what it's for — without approving every purchase.

> Working name. Built for the Dev3pack Global Hackathon (Nov 27–29, 2026) by a team from Cuenca, Ecuador.

## The problem

Ecuador receives billions of dollars a year in remittances. The person sending money from New York or Madrid pays high fees and has no idea what it was spent on. The family back home has no easy way to show it either. Tools that "control" spending usually mean the sender approves each purchase, which is slow and humiliating for a parent at the checkout.

Ecuador is dollarized, so USDC is the same money people already use: no exchange rate, no conversion.

## How it works

1. **The sender (Diego, in New York) tops up USDC** into a vault owned by the program and sets monthly **budgets once**: Health $60, School $80, Food $100, Free $40, plus a separate **$100 emergency reserve**.
2. **At the checkout, the family member (Rosa, in Cuenca) scans the store's QR and taps Pay.** The program only checks that the store is registered and that the balance covers it. One tap, no approval.
3. **Diego sees the receipt instantly**, marked *to be split*.
4. **At home, Rosa splits the payment into budgets** (e.g. a $5.20 supermarket ticket = School 2.50 + Health 1.20 + Food 1.50), optionally attaching a photo hash of the invoice. Anything that doesn't fit a budget goes to *Free*, and Diego can see it.
5. **Health emergencies** can be paid 24/7 from the reserve, only at health stores. Diego gets the receipt as a notice; he doesn't need to approve it.
6. **Diego can withdraw** unused balance at any time, but never the emergency reserve.

Control happens through transparency and budgets, not through permission for every purchase.

### Voice for the family member (ElevenLabs)

Rosa is an older user, so the app reads each payment out loud with **ElevenLabs text-to-speech** (`eleven_flash_v2_5`, Spanish): before paying (*"Va a pagar cinco dólares con veinte centavos en Coral Hipermercados…"*), after paying (how much is left) and when a payment is rejected (why, and what to do). Amounts are spoken in words, not digits.

The API key never reaches the browser: the app calls `/api/tts`, a Vercel serverless function (`api/tts.ts`) that calls ElevenLabs with `ELEVENLABS_API_KEY`. In local development, the Vite dev server serves the same endpoint. If the voice service is unavailable, the app falls back to the browser's built-in voice, so the flow never goes silent.

## On-chain program

Anchor 1.1 program, deployed on **devnet**:

**Program ID:** `DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL` · [Explorer](https://explorer.solana.com/address/DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL?cluster=devnet)

### Accounts

| Account | Seeds | Holds |
|---|---|---|
| `Remesa` | `["remesa", sender, beneficiary]` | sender, beneficiary, mint, 4 budgets (limit, spent), emergency reserve, receipt counter |
| Vault | `["boveda", remesa]` | SPL token account owned by the `Remesa` PDA |
| `Comercio` | `["comercio", wallet]` | store wallet, name, suggested budget, registered flag |
| `Recibo` | `["recibo", remesa, n]` | amount, store, date, state (`PorRepartir` / `Repartido`), split per budget, invoice hash, emergency flag |

### Instructions

| Instruction | Who signs | What it enforces |
|---|---|---|
| `initialize_remesa(limits, emergency)` | sender | creates the remesa and its vault |
| `fund(amount)` | sender | USDC into the vault |
| `register_merchant(name, category)` | store | registers the store (open for the hackathon; a curated registry in production) |
| `pay(amount)` | beneficiary | store registered · amount ≤ vault − emergency reserve → pays the store, creates a receipt *to be split* |
| `reclassify(splits, invoice_hash)` | beneficiary | split sums exactly to the payment · not split twice · overflow of a budget goes to *Free* |
| `emergency_pay(amount)` | beneficiary | health stores only · amount ≤ reserve · does not count against the Health budget |
| `set_bolsillo(category, limit)` | sender | changes a monthly limit |
| `withdraw(amount)` | sender | never touches the emergency reserve |

The fee payer of `pay` is a separate signer, so a sponsor can cover rent and fees for the family member.

### Tests

19 tests with [LiteSVM](https://github.com/LiteSVM/litesvm) in `programs/remesa/tests`:

- **Payment:** top-up reaches the vault · payment leaves a receipt to be split · unregistered store fails · the reserve can't be spent with `pay` · only the beneficiary can pay · invalid category fails
- **Split:** the supermarket example · overflow goes to *Free* · sum that doesn't match fails · can't split twice · only the beneficiary splits · only the sender changes limits
- **Emergency and withdraw:** emergency uses the reserve · health only · capped at the reserve · sender withdraws available balance · reserve can't be withdrawn · only the sender withdraws

## Repository

| Folder | What's inside |
|---|---|
| `programs/remesa` | Anchor program and tests |
| `sdk/` | The contract between program and app: `types.ts`, a mock client (`mock.ts`) with the same rules, the real devnet client (`client.ts`), the IDL and `devnet.json` with demo addresses |
| `scripts/` | Devnet setup, test USDC faucet, end-to-end test |
| `app/` | Web app (Vite + React + TypeScript) with Phantom Connect for Google sign-in |
| `api/` | Vercel function `/api/tts`: ElevenLabs text-to-speech with the key kept on the server |

The app talks only to `sdk/`, so it was built against the mock first and switched to devnet without changing screens.

## Run it

Requirements: Rust, Solana CLI, Anchor 1.1 (on Windows, inside WSL), Node 20+ and Yarn.

```bash
# program
anchor build
cargo test                         # 19 tests

# TypeScript (sdk + scripts)
yarn install
yarn test:sdk                      # mock client tests

# devnet
anchor deploy                      # Anchor.toml points to devnet
yarn devnet:setup                  # test USDC, stores, demo remesa → sdk/devnet.json
yarn demo:reset                    # fresh remesa with the demo numbers (total 368)
yarn devnet:probar                 # real end-to-end: pay, rejection, split, emergency
yarn devnet:usdc <wallet> <amount> # test USDC for any wallet

# app
cd app && npm install && npm run dev
```

The app reads `VITE_USE_MOCK` (see `.env.example`): `true` runs without devnet. For the ElevenLabs voice, put `ELEVENLABS_API_KEY` (and optionally `ELEVENLABS_VOICE_ID`, see `yarn voces`) in `app/.env.local` locally, or in the Vercel project's environment variables.

## Built during the hackathon

Everything in this repository was written during the hackathon, starting with the first commit on Nov 27, 2026 at 10:30 (Ecuador). No previous code was reused. Libraries and the Anchor template are open source.

## What's next

- Mainnet with real USDC and a curated store registry
- Cash-out to local bank accounts for stores (an off-ramp that supports Ecuador)
- Several senders funding the same vault (siblings)
- Recurring top-ups and automatic monthly reset of budgets
- Receipts that keep the category private

## Team

- [@Whiteherobot](https://github.com/Whiteherobot) — on-chain program, sdk, devnet
- [@KAndresMR](https://github.com/KAndresMR) — web app and wallet

## License

[MIT](LICENSE)
