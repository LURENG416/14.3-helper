# 14.3-helper v0.6.0 — 国服 15.11 适配版

## 这是什么

本仓库是 [machinemadefibre-bot/14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper) 的 **fork**，**不是原作**。原作者为 **Fibre**。

本次发布针对 **World of Warships 国服（360）15.11.0 / build 13699747**。

> 如果你玩的是外服或其它版本，请优先使用上游原版。本版装甲数据按国服 15.11 抽取（`meta.realm = CN`），用在其它区服可能数值不符。

## 本版做了什么

### 1. 适配 15.11 客户端

装甲库从 15.8 重建为 15.11 国服数据：

| 指标 | 15.8 | 15.11 |
| --- | --- | --- |
| 舰船数 | 1220 | **1257**（+37） |
| 有侧板 | 1187 | 1223 |
| 有口径 | 1070 | 1103 |
| 有 AP 表 | 968 | 996 |
| 主装实测倾角 | — | **1139** |

新增 37 艘船，含 `Chao_Heng`、`Houston`、`Jiuhua`、`Glorioso`、`Neptunus` 等。1 艘改名：`PASX004_Liberty_modern` → `PXSX004_Liberty_modern`。

### 2. 修复面板不显示（重要）

**根因**：Aslain 管理器会隐式预装 **ModForge**（`Implicit_modforge`）。ModForge 每次启动都从原始文件重建 `gui\battle_elements.xml`，只写入它自己 manifest 声明的元素。旧版经 ModsInstaller 插入的入口会被覆盖，而 `installed_mods.xml` 的「已安装」记录又让 ModsInstaller 不再补插 —— 面板永不出现。

**修法**：改用 ModForge blueprint 挂载（`res_mods\ForgeBlueprints\APOvermatchAssistant.xml`），移除 ModsInstaller 清单。

### 3. 修复启动崩溃

`unbound2` 的 `tf` 元素里，`(text = "-")` / `(text = "+")` 这类**运算符字面量**会导致客户端启动崩溃（`0xC0000005`，`EmptyWindowWithHideBelow`）。已改为 `(bind text "'-'")`。

这个写法在 15.8 时代就存在，与客户端版本无关。

### 4. 修复设置面板

| 问题 | 原因 | 修复 |
| --- | --- | --- |
| 面板空白 | `vblock` 不是有效标签（全库仅此一例） | 改为 `block` |
| 拖动/点击失效 | 父元素 `hitTest=false` 会屏蔽整棵子树 | 根元素 `hitTest=true` + 透明背景 |
| 选项没对齐 | 标签 58px 容纳不下中文 | 改为 72px，值按钮改 `100%` |
| 设置是英文 | 标签硬编码 | 全部改为中英切换，**默认中文** |

## 安装

### 前置条件

本 mod 依赖 **ModForge** 运行，它是 Aslain 管理器隐式预装的组件。只要曾用 Aslain 装过任意 mod 就已具备。

检查游戏目录是否存在 `bin\<版本号>\res_mods\PnFMods\ModForge\`。

### 安装步骤

把 `14.3-helper_v0.6.0_Aslain-patch15.11.zip` **原样**放入：

```text
World of Warships\Aslain_Modpack\Custom_mods
```

然后打开 Aslain's WoWs Mod Manager，保持原有勾选执行安装，启动游戏。

或者直接解压覆盖到 `World of Warships\bin\13699747\res_mods\`。

### 从 0.5.x 升级

**先删除旧清单**，否则可能与新挂载重复：

```text
bin\13699747\res_mods\PnFMods\ModsInstaller_4_3_1\mods\APOvermatchAssistant.xml
```

## 验证

进战斗锁定敌方非潜艇舰船，屏幕中右侧应出现浮动面板。若没有：

1. 检查 `bin\13699747\res_mods\gui\battle_elements.xml` 中 `elementName="OA_APOvermatchAssistant"` 是否有且仅有一处
2. 查看 `World of Warships\profile\python.log`，搜索 `APOvermatchAssistant`，应见 `[ModForge] 'APOvermatchAssistant': insert on gui/battle_elements.xml;`
3. 详细排查步骤见 README

## 已知限制

- 118 艘船的主装倾角仍为估算值（客户端几何信息不足）
- 部分新船 AP 表为空：`Black_Hornet`、`Halcon`、`Akagi`、`Kronshtadt`、`Musashi`、`Incomparable` 等
- 材质名表固定 255 项；若客户端引入新材质 ID，相关装甲组可能为空
- AP 穿深为确定性近似计算，非客户端真实弹道
- 判断结果保留约 5% 误差余量，`△` 表示临界区间

## 授权

上游仓库当前未声明 LICENSE。本 fork 保留原作者署名与全部提交历史，未移除任何版权标识。若原作者对二次发布有异议，将配合调整或撤下。

## 致谢

- **Fibre** — 原作者
- **TTaro_** — ModForge / TTaroModUtils
- **landaire** — wows-toolkit / wowsunpack
- **Aslain** — Modpack 管理器

## 校验

```
文件名：14.3-helper_v0.6.0_Aslain-patch15.11.zip
大小：约 514 KB
条目数：20
```
