# Chipet · 芯宠

[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)
![Chains](https://img.shields.io/badge/chains-X%20Layer%20%7C%20BSC-black)

**[线上站点](https://chipet.web3book.io)** · **[X (@chipet_)](https://x.com/chipet_)** · **[项目介绍](docs/chipet-intro.md)**

Chipet 是一款部署在 **X Layer** 与 **BSC** 上的链上电路宠物游戏（TapeOut 生态项目）：每只芯宠的「心脏」都是一枚真实的 **TapeOut 电路网表**——毛色外观、通电互动、对战功率与牵线合体，都由这张电路逐门求值算出。

不连钱包即可在浏览器完整试玩；连接钱包后，可在 **X Layer** / **BSC** 链上孵化、饲养、对战与社交，也能直接在站内实验室编写 HDL 电路、参与擂台悬赏，并把冠军电路焊进自家芯宠。

---

## 核心功能

### 玩家玩法
- **家园 & 养成（`/` · `/pet/:id` · `/kitties`）**：起名敲蛋孵化芯宠，稀有度与外观由电路身份确定性派生；支持喂食、通电玩耍（拨引脚对齐目标输出）、摸头对话及宠物分享页（`/pet/s/:share`）；链上资产通过 Multicall3 批量直读。
- **副心脏（Aux-heart Crest）**：可将实验室擂台冠军电路焊入自家芯宠作为副心脏，普通出招功率 **+1**，打通黑客松电路创作与日常养成对战。
- **遛猫大道（`/walk`）**：带芯宠沿林荫大道散步的互动小游戏，包含真实步态动画、心脏 X 光透视与音效，沿途偶遇其他玩家与猫狗并收集小鱼干。
- **训练场对战（`/train`）**：每回合由心脏网表算出攻 / 防 / 技三招功率（互相克制），可挑战芯片 Bug 或切磋真实链上芯宠；支持先浏览阵容，开打时引导孵化。
- **广场社交 & 邻居（`/plaza` · `/neighbors`）**：连接钱包每日签到领小鱼干、浏览社区动态流（显示芯宠昵称、支持点赞与缓存分页）、拜访邻居留言送礼，以及花鱼干与邻居**牵线合体**（两颗心脏通过 REF 串联，对战中释放无视克制的合体技）。
- **图鉴 & 玩法手册（`/dex` · `/guide`）**：收录 8 个物种与心脏电路图鉴；内置完整 Playbook（含养成、对战、遛猫大道、实验室与 `$CHIPET` 经济说明）。

### 开发者 / 黑客松实验室
- **TapeArena 悬赏擂台（`/lab` · `/lab/new` · `/lab/bounty/:id`）**：发布电路悬赏与测试向量，提交电路并由合约链上 `eval` 比拼门数发奖。
- **Studio 设计器（`/lab/studio`）**：浏览器内编写 TapeHDL 并编译为 NAND 网表，与链上评测规则完全一致。
- **ComponentLibrary 组件库（`/lab/library`）**：链上登记可复用电路模块，支持引用与分成。

### 商店与 `$CHIPET` 经济（`/shop` · `/token`）
- **核心养成永久免费**：普通孵化、喂食、通电、对战、签到、牵线、图鉴与电路设计器均无门槛。
- **`$CHIPET` 消耗销毁闭环**：商店提供限定彩蛋、能量快充、鱼干礼包、扩线友位、遛猫夜场通行证与排位入场等 SKU，同时在 `/token` 展示训练场胜场日榜候选。当前为演示消耗模式（内置演示余额水龙头），代币模型研究中，计划在 BSC / X Layer 链上发行；商店亦支持按当前网络读取生态代币 BEM。

---

## 已部署合约

当前主网 **hatchPrice = 0**（免费孵化）。付款需精确匹配 `msg.value == hatchPrice`，少付或多付均会 revert。

| 链 | Chain ID | Chipet | Factory | Template CPU | TapeArena | ComponentLibrary |
|---|---|---|---|---|---|---|
| X Layer | 196 | [`0x7071…F460`](https://www.oklink.com/xlayer/address/0x70710a88AFb5e02d7556B1F592E512f4CdBAF460) | `0x1f09…0761` | `0x5509…37d3` | `0x0414…7074` | `0xF02d…e581` |
| BSC | 56 | [`0x2Bb4…f8EC`](https://bscscan.com/address/0x2Bb41FC274c7e87d169Dd85ba55e317f4CCcf8EC) | `0x6822…F7e2` | `0x09a9…9029` | `0x836A…884E` | `0xcf10…481F` |

完整地址登记见 [`packages/chain/src/deployments.json`](packages/chain/src/deployments.json)。

---

## 仓库结构

```text
web/                 前端应用（Vite + React + Tailwind + wagmi / RainbowKit，中英双语）
packages/chain/      合约 ABI、链上读写 SDK、部署地址登记
packages/netlist/    TapeHDL / NAND 网表解析与本地仿真器
contracts/           Chipet、TapeArena、ComponentLibrary Solidity 合约与 Foundry 测试/脚本
server/              Hono + Redis 后端（广场动态、榜单、链上芯宠增量归档、AI 与管理后台）
deploy/              生产部署配置（Caddy、Docker API 与静态站点部署脚本）
docs/                项目介绍、参赛申报与部署文档
```

---

## 本地开发

### 前端与后端
```bash
npm ci
npm run dev          # 启动本地开发服务（web → http://localhost:5288）
npm run dev:web      # 仅启动前端
npm run dev:server   # 仅启动 Hono 后端
npm run build:web    # 构建生产包 → web/dist
npm test             # 运行 netlist 与 server 测试
```

### 智能合约（需 [Foundry](https://book.getfoundry.sh/)）
```bash
cd contracts
cp .env.example .env                 # 填写 X_LAYER_PRIVATE_KEY / BSC_PRIVATE_KEY（勿提交）
forge test                           # 本地单元测试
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

- **孵化资金安全**：`Chipet` 孵化使用 `nonReentrant` 保护；国库收款失败则整笔回滚，合约不截留原生币。
- **权限边界**：仅合约 owner 可修改 `hatchPrice` / `treasury` / 模板电路；开启收费前务必确保 `treasury != address(0)`。
- **私钥与凭据**：部署私钥仅存放在 `contracts/.env`（已加入 `.gitignore`），严禁提交至仓库。

---

## License

Released under the [MIT License](LICENSE).
