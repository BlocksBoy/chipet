# Chipet · 芯宠

[![License: MIT](https://img.shields.io/badge/license-MIT-2a9d8f)](./LICENSE)
[![Chains](https://img.shields.io/badge/chains-X%20Layer%20%7C%20BSC-1a2e28)](./packages/chain/src/deployments.json)
[![Live App](https://img.shields.io/badge/app-chipet.web3book.io-e07a45)](https://chipet.web3book.io)
[![X](https://img.shields.io/badge/X-@chipet__-111111)](https://x.com/chipet_)

**简体中文** · [English](./README.en.md)

> Chipet（芯宠）是一款 X Layer 上的加密猫游戏——每只芯喵的心脏都是一枚真实的 TapeOut 电路，养成、对战、牵线合体，全由这枚电路算出来。

**[立即试玩](https://chipet.web3book.io)** · **[玩法手册](https://chipet.web3book.io/guide)** · **[X (@chipet_)](https://x.com/chipet_)** · **[合约地址](./packages/chain/src/deployments.json)**

---

## 为什么是电路宠物？

普通链游宠物只是一张静态图片加几行属性表；而在 **Chipet** 里，每只芯喵的「心脏」都是一枚可求值的 **TapeOut NAND 电路网表**：

- **同一电路，同一张脸**：毛色、瞳色、花纹、耳型与物种由电路身份确定性派生。
- **玩法即电路求值**：通电玩耍需拨动引脚对齐目标输出；对战攻 / 防 / 技三招功率由输入位流逐门仿真算出。
- **社交合体即串联电路**：与邻居牵线后，两只芯喵的主心脏通过 `REF` 互相引用，在对战中释放无视克制的合体技。
- **开发者与玩家闭环**：在站内实验室写 TapeHDL、打擂台悬赏，冠军电路可直接焊入自家芯喵作为**副心脏**，获得普通出招功率 `+1`。

```text
玩家轨（消费侧）                          开发者 / 黑客松轨（实验室）
────────────────────────                 ──────────────────────────
家园孵化 · 养成 · 图鉴                    Studio：TapeHDL → NAND 网表仿真
遛猫大道 · 训练场对战                     TapeArena：悬赏 · 向量 · 链上 eval
广场社交 · 邻居牵线合体                   ComponentLibrary：电路复用与分成
副心脏（普通出招功率 +1）  ◀────────────  冠军电路焊入自家芯喵
```

---

## 核心功能

| 模块 | 入口 | 说明 |
|---|---|---|
| **家园与养成** | `/` · `/pet/:id` · `/kitties` | 起名敲蛋孵化芯宠；支持喂食、通电玩耍、摸头对话与分享卡片（`/pet/s/:share`）；链上资产通过 Multicall3 批量直读 |
| **副心脏** | `/pet/:id` | 将 TapeArena 擂台冠军电路焊入芯喵作为可换装副心脏，普通出招功率 **+1** |
| **遛猫大道** | `/walk` | 沿林荫大道遛猫互动小游戏，含真实步态动画、心脏 X 光透视与音效，沿途邂逅路人猫狗并收集小鱼干 |
| **训练场对战** | `/train` | 心脏电路每回合算出攻 / 防 / 技功率（三角克制），可打芯片 Bug 或切磋真实链上芯喵 |
| **广场与邻居** | `/plaza` · `/neighbors` | 连接钱包每日签到领鱼干、浏览动态流与点赞、拜访邻居留言送礼，以及花鱼干**牵线合体** |
| **图鉴与手册** | `/dex` · `/guide` | 收录 8 个物种与心脏电路图鉴；内置完整 Playbook（含养成、对战、遛猫大道、实验室与 `$CHIPET` 经济） |
| **实验室** | `/lab` · `/lab/studio` · `/lab/library` | 站内编写 TapeHDL 并本地仿真，参与或发布 TapeArena 链上悬赏，浏览与引用 ComponentLibrary 组件库 |
| **商店与 `$CHIPET`** | `/shop` · `/token` | 核心养成永久免费；`$CHIPET` 用于进阶消耗并支付即销毁（当前为演示余额与胜场日榜候选，计划在 BSC / X Layer 链上发行） |

---

## 已部署合约

当前主网 `hatchPrice = 0`（免费孵化）。付款需精确匹配 `msg.value == hatchPrice`，少付或多付均会 revert。

| 网络 | Chain ID | Chipet | Factory | Template CPU | TapeArena | ComponentLibrary |
|---|---:|---|---|---|---|---|
| **X Layer** | `196` | [`0x7071…F460`](https://www.oklink.com/xlayer/address/0x70710a88AFb5e02d7556B1F592E512f4CdBAF460) | `0x1f09…0761` | `0x5509…37d3` | `0x0414…7074` | `0xF02d…e581` |
| **BSC** | `56` | [`0x2Bb4…f8EC`](https://bscscan.com/address/0x2Bb41FC274c7e87d169Dd85ba55e317f4CCcf8EC) | `0x6822…F7e2` | `0x09a9…9029` | `0x836A…884E` | `0xcf10…481F` |

完整地址登记见 [`packages/chain/src/deployments.json`](./packages/chain/src/deployments.json)。

---

## 仓库结构

```text
web/                 前端应用（Vite + React + Tailwind + wagmi / RainbowKit，中英双语）
packages/chain/      合约 ABI、链上读写 SDK、Multicall3 与部署地址登记
packages/netlist/    TapeHDL / NAND 网表解析与本地仿真器（与链上 eval 同规则）
contracts/           Chipet、TapeArena、ComponentLibrary Solidity 合约与 Foundry 测试/脚本
server/              Hono + Redis 可选后端（广场动态、榜单、链上芯宠增量归档与 AI 助手）
scripts/             本地开发、部署同步与 DeWEB 打包辅助脚本
```

---

## 本地开发

> 需要 **Node.js 20+**；合约测试与部署需安装 [Foundry](https://book.getfoundry.sh/)。

### 1. 启动前端与后端

```bash
npm ci
npm run dev          # 启动本地开发服务（web → http://localhost:5288）
npm run dev:web      # 仅启动前端
npm run dev:server   # 仅启动 Hono 后端
npm run build:web    # 构建生产包 → web/dist
npm test             # 运行 netlist 与 server 测试
```

不连钱包也可在浏览器本地完整体验孵化、养成、对战、遛猫与设计器仿真。

### 2. 智能合约测试与部署

```bash
cd contracts
cp .env.example .env                 # 填写本地部署私钥（.env 已加入 .gitignore，切勿提交）
forge test                           # 运行本地单元测试
FORK=1 forge test --match-test fork_ # 主网 fork 与已部署合约核对
```

主网部署脚本（会广播真实交易，请谨慎执行）：

```bash
cd contracts
HATCH_PRICE=0 ./script/deploy-chipet-xlayer.sh
HATCH_PRICE=0 ./script/deploy-chipet-bsc.sh
# 同步最新地址到 packages/chain/src/deployments.json：
npx tsx scripts/sync-deployments.ts
```

---

## 安全说明

- **孵化资金安全**：`Chipet` 孵化具备 `nonReentrant` 保护；国库收款失败则整笔回滚，合约不截留原生币。
- **权限边界**：仅合约 owner 可修改 `hatchPrice`、`treasury` 与模板电路；开启收费前务必确保 `treasury != address(0)`。
- **确定性一致性**：浏览器网表仿真与链上 `eval` 遵循同一套 NAND / REF 规则，可独立复现验证。
- **敏感信息隔离**：所有部署私钥、API Key 与服务端配置均通过 `.env` 注入并被 `.gitignore` 排除，不包含在开源仓库内。

---

## License

Released under the [MIT License](./LICENSE).
