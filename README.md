# Extract Compare / 拾比

浏览器产品规格对比工具。打开多个产品页，逐个抓取规格到本地清单，并排对齐成对比表。

**一句话**：把看过的产品页变成一张带来源的规格对比矩阵。缺失字段留空，系统不猜。

Manifest V3 · TypeScript · esbuild · 零依赖 · 零后端 · 零账号

## 功能（V1）

| 功能 | 说明 |
|---|---|
| 结构化采集 | 读 Product / Offer / AggregateOffer JSON-LD、微数据、规格表、OG 元信息 |
| 本地产品库 | URL 归一化去重，跨页面累积，勾选 ≥2 款进入对比 |
| 动态规格对齐 | 所有产品的规格键取并集，字面归一化对齐；**不判同义、不生成** |
| 手动补齐 | 缺失字段可手动编辑（用户填，系统不猜） |
| 多格式导出 | Markdown / CSV / 文本 / 打印，均带来源链接 |
| 广告位 | 配置驱动，可单独关闭，设置页有总开关 |

**隐私**：所有数据存在本机 chrome.storage.local，没有服务器、没有账号、没有统计；零 host 权限，只读当前页面已有数据。

**边界**：拾聘 = 招聘页（JobPosting）→ 岗位对比；拾比 = 产品页（Product/规格表）→ 规格对比。数据源、字段模型、场景均不同。

## 构建

```bash
npm ci
npm run typecheck
npm run build:all          # dist/ (Chrome/Edge/Opera) + dist-firefox/
npm run pack               # 四个渠道包 -> release/
node scripts/pack-source.mjs  # 源码包
```

快捷键：**Alt+Shift+P**（与全系列不冲突）。扩展 ID：`extract-compare@localfirst.dev`。
