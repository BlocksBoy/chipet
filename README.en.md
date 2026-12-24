# Chipet

[![License: MIT](https://img.shields.io/badge/license-MIT-2a9d8f)](./LICENSE)
[![Chains](https://img.shields.io/badge/chains-X%20Layer%20%7C%20BSC-1a2e28)](./packages/chain/src/deployments.json)
[![Live App](https://img.shields.io/badge/app-chipet.web3book.io-e07a45)](https://chipet.web3book.io)
[![X](https://img.shields.io/badge/X-@chipet__-111111)](https://x.com/chipet_)

[简体中文](./README.md) · **English**

> Chipet is an on-chain crypto-cat game on X Layer — every kitty's heart is a real TapeOut circuit, and its looks, raising, battles, and fusion moves are all computed directly from that circuit.

**[Launch App](https://chipet.web3book.io)** · **[Playbook](https://chipet.web3book.io/guide)** · **[X (@chipet_)](https://x.com/chipet_)** · **[Deployments](./packages/chain/src/deployments.json)**

---

## Why Circuit Pets?

Most on-chain pets are static images paired with a flat stats table. In **Chipet**, each kitty's heart is an evaluable **TapeOut NAND netlist**:

- **Deterministic looks**: Coat, eyes, pattern, ears, and species are derived deterministically from the circuit identity — same circuit, same face.
- **Play equals circuit evaluation**: Power Play toggles input pins to match target outputs; Training battles compute Attack / Defense / Tech power gate-by-gate from input bitstreams.
- **Social fusion is circuit composition**: Linking with a neighbor connects two main hearts via `REF` references, unlocking a counter-ignoring fusion move in battle.
- **Builder-to-player loop**: Write TapeHDL circuits in the in-app Lab, win TapeArena bounties, and weld winning circuits onto your kitty as an **Aux Heart** for `+1` normal move power.

```text
Player Track                             Builder / Hackathon Track
────────────────────────                 ──────────────────────────
Home Hatch · Raise · Dex                 Studio: TapeHDL → NAND netlist sim
Cat Boulevard · Training Battles         TapeArena: Bounties · Vectors · On-chain eval
Plaza Social · Neighbor Fusion           ComponentLibrary: Reusable circuits & royalties
Aux Heart (+1 normal power)  ◀─────────  Weld bounty-winning circuit onto your Chipet
```

---

## Features

| Module | Route | Highlights |
|---|---|---|
| **Home & Raising** | `/` · `/pet/:id` · `/kitties` | Name and crack eggs to hatch; feed, Power Play, pat, talk, and share cards (`/pet/s/:share`); reads on-chain pets in batches via Multicall3 |
| **Aux Heart Crest** | `/pet/:id` | Weld a TapeArena bounty-winning circuit onto your Chipet as a swappable crest for **+1** normal battle power |
| **Cat Boulevard** | `/walk` | Tree-lined boulevard walk minigame with realistic gaits, heart X-ray view, sound effects, neighbor encounters, and fish treats |
| **Training Battles** | `/train` | Heart netlist evaluates Attack / Defense / Tech power each turn (rock-paper-scissors triangle); fight bugs or spar real on-chain Chipets |
| **Plaza & Neighbors** | `/plaza` · `/neighbors` | Wallet daily check-in for fish treats, community feed with Chipet nicknames & likes, neighbor visits/gifts, and **linking for fusion** |
| **Dex & Playbook** | `/dex` · `/guide` | Collect 8 species and heart circuits; full interactive Playbook covering raising, battles, walks, Lab, and `$CHIPET` economy |
| **Lab (TapeArena)** | `/lab` · `/lab/studio` · `/lab/library` | Write TapeHDL with deterministic local simulation, create or compete in on-chain bounties, and browse ComponentLibrary modules |
| **Shop & `$CHIPET`** | `/shop` · `/token` | Core raising stays free forever; `$CHIPET` powers optional premium spend-and-burn items (demo faucet & daily wins board live; on-chain launch planned for BSC / X Layer) |

---

## Deployed Contracts

Mainnet currently runs with `hatchPrice = 0` (free hatching). Payment must match `msg.value == hatchPrice` exactly, otherwise the transaction reverts.

| Network | Chain ID | Chipet | Factory | Template CPU | TapeArena | ComponentLibrary |
|---|---:|---|---|---|---|---|
| **X Layer** | `196` | [`0x7071…F460`](https://www.oklink.com/xlayer/address/0x70710a88AFb5e02d7556B1F592E512f4CdBAF460) | `0x1f09…0761` | `0x5509…37d3` | `0x0414…7074` | `0xF02d…e581` |
| **BSC** | `56` | [`0x2Bb4…f8EC`](https://bscscan.com/address/0x2Bb41FC274c7e87d169Dd85ba55e317f4CCcf8EC) | `0x6822…F7e2` | `0x09a9…9029` | `0x836A…884E` | `0xcf10…481F` |

Full deployment registry: [`packages/chain/src/deployments.json`](./packages/chain/src/deployments.json).

---

## Repository Structure

```text
web/                 Frontend app (Vite + React + Tailwind + wagmi / RainbowKit, EN / ZH)
packages/chain/      Contract ABIs, read/write SDK, Multicall3 helpers, and deployment registry
packages/netlist/    TapeHDL / NAND netlist parser & local simulator (matches on-chain eval)
contracts/           Chipet, TapeArena, and ComponentLibrary Solidity contracts + Foundry tests
server/              Optional Hono + Redis backend (Plaza feed, leaderboard, incremental archive, AI)
scripts/             Local dev, deployment sync, and DeWEB packaging utilities
```

---

## Local Development

> Requires **Node.js 20+**; contract tests and deployment require [Foundry](https://book.getfoundry.sh/).

### 1. Frontend & Backend

```bash
npm ci
npm run dev          # Start local dev server (web → http://localhost:5288)
npm run dev:web      # Frontend only
npm run dev:server   # Hono backend only
npm run build:web    # Production build → web/dist
npm test             # Run netlist & server tests
```

You can play the full local loop (hatch, raise, battle, walk, Studio simulation) in the browser without connecting a wallet.

### 2. Smart Contracts

```bash
cd contracts
cp .env.example .env                 # Add local deploy key (.env is gitignored; never commit)
forge test                           # Local test suite
FORK=1 forge test --match-test fork_ # Mainnet fork & deployed contract checks
```

Mainnet deploy scripts (broadcast real transactions — use with care):

```bash
cd contracts
HATCH_PRICE=0 ./script/deploy-chipet-xlayer.sh
HATCH_PRICE=0 ./script/deploy-chipet-bsc.sh
# Sync deployed addresses into packages/chain/src/deployments.json:
npx tsx scripts/sync-deployments.ts
```

---

## Security Notes

- **Hatch payment safety**: `Chipet` hatching is `nonReentrant`; if the treasury transfer fails, the entire transaction reverts and the contract retains no native tokens.
- **Admin boundaries**: Only the owner can update `hatchPrice`, `treasury`, or template circuits; always verify `treasury != address(0)` before setting a non-zero price.
- **Deterministic verification**: Browser simulation and on-chain `eval` follow the exact same NAND / REF semantics.
- **Secret hygiene**: Private keys, API keys, and deployment configs live exclusively in gitignored `.env` files and are never committed to the repository.

---

## License

Released under the [MIT License](./LICENSE).
