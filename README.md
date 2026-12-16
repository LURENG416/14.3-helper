# 14.3-helper（国服 15.11 适配版）

[English](README.en.md)

`14.3-helper` 是一个 World of Warships 战斗内辅助 UI mod。它会读取你当前选中的弹种、锁定目标、双方舰船数据和本地装甲数据库，显示这发炮弹对目标关键装甲区域的碾压或击穿判断。

> **当前版本：`0.6.0_bugfixed_1`，适配 World of Warships 国服 15.11.0（build 13699747）**
>
> 本仓库基于 [machinemadefibre-bot/14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper) 二次开发，**并非原作**。原作者为 **Fibre**。详见下方「关于本分支」。

## 关于本分支

这是一个 **fork**，不是原作者维护的版本。

| | |
| --- | --- |
| 上游项目 | <https://github.com/machinemadefibre-bot/14.3-helper> |
| 原作者 | Fibre |
| 本分支工作 | 适配国服 15.11 客户端；改用 ModForge blueprint 挂载；修复启动崩溃与设置面板；重生成 15.11 装甲数据 |
| 适配客户端 | **国服 360（CN）** 15.11.0 / build `13699747` |

**用户请注意区分**：如果你用的是外服或其它版本，请优先使用上游原版。本分支的装甲数据是按国服 15.11 抽取的，`meta.realm = CN`，用在其它区服可能数值不符。

**授权说明**：上游仓库当前未声明 LICENSE。本 fork 保留原作者署名与全部历史提交，未移除任何原有版权标识。若原作者对二次发布有异议，本分支将配合调整或撤下。

## 功能

- AP 碾压：先按 `口径 / 14.3` 判断是否可以碾压。能碾压就视为可以击穿。
- AP 穿深：不能碾压时，使用本地 AP 弹参数和预计算穿深表，结合当前距离、落弹角、相对航向角、装甲倾角和主装横向弯曲角，按弹道方向穿深与弹道路径等效厚度判断是否能击穿。
- 主装判断：目标可见且锁定时，实时读取己方和目标 `mapPosition.position/yaw` 计算相对航向角，再换算主装入射角。
- 主装数据：战列舰、巡洋舰、航母等使用提取出的主装带厚度和倾角范围；缺失时会回退侧板作为估算。驱逐舰没有独立主装带时，使用侧板作为主装参与 AP 判断。
- 潜艇目标：目标是潜艇时不显示面板。
- HE / SAP：按当前炮弹穿深判断是否可以击穿目标装甲。
- `My gun` / `Enemy gun`：`My gun` 显示我方当前弹种打目标；`Enemy gun` 显示目标主炮能否威胁我方装甲。
- `Enemy gun` 模式规则：目标有 SAP 时优先显示 SAP 穿深；没有 SAP 时，目标主炮口径小于 `283 mm` 显示 HE 穿深，`283 mm` 及以上显示 AP 碾压。
- AP 显示规则：根据落弹角和相对航向角，只显示当前最相关的甲板/侧板、主装，或艏艉/延伸带碾压结果。
- 结果符号：`√` 表示可以击穿，`×` 表示不能击穿，`△` 表示临界或部分可击穿，`?` 表示缺少数据。
- AP 临界区：穿深判断保留约 `5%` 误差余量，避免把经验公式边界值显示得过于绝对。
- 面板文本：主文本保持固定白色，用 `ATK` / `DEF` 区分攻击和防御视角；结果符号使用紧凑颜色区分。
- 支持中文和英文 UI，语言选项显示为 `ZH` / `EN`，**默认中文**。
- 支持拖动、缩放、锁定位置、重置位置、调整背景透明度和默认关闭的加载诊断指示器。

这个 mod 只读取当前战斗目标、当前弹种和本地数据库。不提供自动瞄准，不显示隐藏敌人，不注入游戏进程。

## 设置

战斗中悬浮窗口左侧有一个 `CFG` 小按钮（鼠标移动时显现），可以打开 `14.3-helper` 自带设置页。

可调项目：

| 设置 | 说明 |
| --- | --- |
| `语言` | `ZH` / `EN` 切换 |
| `模式` | `My`（我方打目标）/ `Enemy`（目标打我方） |
| `缩放` | `0.7x` – `1.5x` |
| `锁定` | `ON` 后固定位置，不可拖动（设置仍可改） |
| `透明度` | 背景不透明度 `0%` – `100%` |
| `诊断` | 显示加载诊断指示器，排查「mod 未加载」时打开 |
| `重置` / `位置` | 清除保存的位置，回到默认坐标 |

按住 `Alt` 可临时反转当前显示模式，松开后恢复，不会改写保存的默认值。

> **注意**：设置会写入游戏的 `preferences.xml`（挂在 `chatBoxWidth` 节点下）。不同步游戏云存档时，换机器需要重新设置。

## 安装

### 前置条件

本 mod 依赖 **ModForge** 运行。它是 Aslain 管理器的隐式预装组件（`Implicit_modforge`），只要你是通过 Aslain Modpack 管理器安装过任意 mod，就已经具备。

如果你检查游戏目录，应当能看到：

```text
World of Warships\bin\<版本号>\res_mods\PnFMods\ModForge\
World of Warships\bin\<版本号>\res_mods\gui\unbound\mods\
```

如果没有这个目录，说明你从未通过 Aslain 管理器安装过东西。这种情况下请先装一次任意 Aslain mod，或者手动获取 ModForge。

### 方式一：Aslain Custom_mods（推荐）

1. 从 Releases 下载 `14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip`。
2. 把 zip **原样**放进：

```text
World of Warships\Aslain_Modpack\Custom_mods
```

3. 打开 **Aslain's WoWs Mod Manager**，随便勾选一个 mod（或保持你原来的选择），执行安装。
4. 启动游戏，进战斗验证。

zip 内部结构从 `res_mods\...` 开始，管理器会把它解压到正确的 `bin\<版本号>\res_mods` 下。

### 方式二：手动解压

不想动 Aslain 的话，直接把 zip 解压覆盖到游戏目录：

```text
World of Warships\bin\13699747\res_mods\
```

解压后应存在以下文件：

```text
bin\13699747\res_mods\ForgeBlueprints\APOvermatchAssistant.xml
bin\13699747\res_mods\gui\unbound2\PnFMods\APOvermatchAssistant.unbound
bin\13699747\res_mods\PnFMods\APOvermatchAssistant\Main.py
bin\13699747\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.py
...（其余 overmatch_*.py 与 data/armor_overmatch.json）
```

启动游戏时，ModForge 会自动扫描 `ForgeBlueprints\`，把 `OA_APOvermatchAssistant` 挂到 `gui\battle_elements.xml` 的 `MainHud` 之后。

### 验证是否装好

进战斗后锁定一艘敌方非潜艇舰船，屏幕中右侧应出现浮动面板。如果没出现，按顺序检查：

1. **文件是否到位**：确认上面列出的四个文件都存在。
2. **挂载是否生效**：打开 `bin\<版本号>\res_mods\gui\battle_elements.xml`，搜索 `elementName="OA_APOvermatchAssistant"`，对应的 `<element>` 应当有**且仅有一处**。
3. **ModForge 是否识别**：查看 `World of Warships\profile\python.log`，搜索 `APOvermatchAssistant`，正常应看到：

```text
[ModForge] NN. APOvermatchAssistant 0.6.0 (priority 0)
[ModForge] 'APOvermatchAssistant': insert on gui/battle_elements.xml;
```

如果看到下面这条报错，说明 blueprint 里的 `rootElementId` 和 `.unbound` 里的元素名不一致（一般不会发生在正式包上）：

```text
element 'unbound2APOvermatchAssistant' elementName='...' matches no (def element ...) under gui/unbound2/
```

4. **是否有其它 mod 冲突**：检查 `python.log` 中 `ModForge` 的 `done in ... installed=...` 统计，以及有没有 `conflicts=` 非零。

### 卸载

删除以下四项即可，其它 mod 不受影响：

```text
bin\<版本号>\res_mods\ForgeBlueprints\APOvermatchAssistant.xml
bin\<版本号>\res_mods\gui\unbound2\PnFMods\APOvermatchAssistant.unbound
bin\<版本号>\res_mods\PnFMods\APOvermatchAssistant\
```

`gui\battle_elements.xml` 里的挂载项会在下次启动时被 ModForge 自动清理。

## 与旧版安装方式的差异（重要）

`0.5.x` 及更早版本走 **ModsInstaller** 体系，把入口写进 `PnFMods\ModsInstaller_4_3_1\mods\`。从 `0.6.0` 起改用 **ModForge blueprint**。

原因是 ModForge 每次启动都会从原始文件重建 `gui\battle_elements.xml`，只写入它自己 manifest 声明的元素。旧方案插入的入口会被覆盖，而且 `installed_mods.xml` 的「已安装」记录会让 ModsInstaller 不再补插，导致面板永远不出现。

如果你之前装过 `0.5.x`，建议先删掉旧的 `PnFMods\ModsInstaller_4_3_1\mods\APOvermatchAssistant.xml` 再装新版，避免重复插入。

## 更新记录

### 0.6.0_bugfixed_2

彻底修复整屏鼠标拦截，同时恢复面板交互。`bugfixed_1` 只解决了一半，会带来新问题，请直接用本版。

- **现象**：按住 `Ctrl` 时其它 mod 的悬浮界面不响应、按 `M` 打开的地图无法点选导航。
- **真正原因**：面板根容器铺满整个屏幕，并且带 `backgroundColor`。**带背景绘制的节点即使 alpha=0 也参与命中测试**，这层隐形的全屏画面把点击全截走了。
- **修复**：根容器只保留宽高，移除 `backgroundColor` 与 `hitTest` 声明，与同样铺满全屏且工作正常的 `TTaroTeamPanel` 保持一致。命中测试交给内部面板、`CFG` 按钮与拖动区各自声明。
- **附**：关闭了误开的诊断指示器。

> `hitTest` 不能用来解决这个问题：父层设为 `false` 会屏蔽整棵子树（面板拖不动、`CFG` 点不开），设为 `true` 则整层拦截（吞掉全屏点击）。必须移除背景绘制本身。

### 0.6.0_bugfixed_1

首次尝试修复整屏鼠标拦截，但引入了面板无法拖动、`CFG` 无响应的问题。已被 `bugfixed_2` 取代。

- 当时的判断是把根容器与挂载外层都改为 `hitTest = false`，实际导致子树被整体屏蔽。
- 若你正在用这一版，请升级到 `bugfixed_2`。

### 0.6.0

首个国服 15.11 适配版：装甲库重建（1257 艘）、改用 ModForge blueprint 挂载、修复启动崩溃与设置面板。

## 构建

完整检查：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\test.ps1
```

包含打包产物校验：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\test.ps1 -Build
```

只跑规则与数据断言：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\test-rule.ps1
```

单独打包：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1
```

构建时会提示输入游戏 patch 版本；直接回车会使用项目里的 target 游戏版本 `15.11`。也可以显式指定：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1 -PatchVersion 15.11
```

输出示例：

```text
dist\14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip
```

构建并直接复制到 Aslain `Custom_mods`：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1 -PatchVersion 15.11 -AslainCustomModsDir "S:\SteamLibrary\steamapps\common\World of Warships\Aslain_Modpack\Custom_mods"
```

## 更新装甲数据库

装甲数据库在：

```text
src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json   （源）
src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.py     （游戏内加载，ModsAPI 屏蔽 json 模块）
src\res_mods\gui\unbound2\PnFMods\APOvermatchAssistant.unbound        （内联 OA_ARMOR_DB，供 unbound 面板用）
```

三份必须保持同一个 `gameBuild`，`tools\test.ps1` 会校验 JSON 与 unbound 的一致性。

完整流程见 `docs/VERSION_UPDATE.md`。简述：

```powershell
# 1. 抽 GameParams（国服）
.\tools\wowsunpack-git\bin\wowsunpack.exe --game-dir "G:\World_of_Warships_CN360" `
    game-params --id CN build\gameparams\GameParams_<build>_CN.json

# 2. 解几何（注意 glob 必须带前导斜杠）
.\tools\wowsunpack-git\bin\wowsunpack.exe --game-dir "G:\World_of_Warships_CN360" `
    extract --flatten --strip-prefix -o build\scratch\ship_geometry_flat `
    "/content/gameplay/*/ship/**/*.geometry"

# 3. 三步生成
node tools\generate-armor-db-fast.mjs --game-dir "G:\World_of_Warships_CN360" `
    --game-params-json build\gameparams\GameParams_<build>_CN.json `
    --out-path src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json `
    --realm CN --project-root .
node tools\normalize-deck-values.mjs src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json
node tools\refine-side-from-geometry.mjs --db src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json `
    --game-params build\gameparams\GameParams_<build>_CN.json --geometry-dir build\scratch\ship_geometry_flat

# 4. 派发派生副本
node tools\emit-python-armor-db.mjs
node tools\generate-unbound-armor-db.mjs

# 5. 审计差异
node tools\compare-armor-db.mjs <旧库.json> src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json
```

## 准确性说明

装甲数据来自 `wowsunpack` 从客户端 `GameParams` 与模型几何提取，不是官方导出。已知局限：

- 主装倾角对 1257 艘中的 1139 艘为几何实测，其余 118 艘为估算（`estimated: true`）。
- 部分舰船的装甲材质无法从客户端分离，采用已知修正值或回退到侧板。
- AP 穿深表为确定性近似计算，非客户端真实弹道。
- 判断结果保留约 `5%` 误差余量，`△` 表示处于临界区间。

## 仓库结构

```text
src/res_mods/
  ForgeBlueprints/APOvermatchAssistant.xml      ModForge 挂载声明（0.6.0 起）
  gui/unbound2/PnFMods/APOvermatchAssistant.unbound   面板实现 + 内联装甲库
  PnFMods/APOvermatchAssistant/
    Main.py                 WoWS 运行时集成（battle 生命周期、目标/弹种读取）
    overmatch_constants.py  API 版本、常量、UI 文案、默认 payload
    overmatch_database.py   装甲库加载与舰船查找
    overmatch_rules.py      弹种规则、装甲状态、显示文本
    overmatch_payload.py    装甲记录 + 规则 → UI payload
    overmatch_utils.py      防御性取值、数值转换、口径归一化
    overmatch_logging.py    WoWS 日志桥
    data/armor_overmatch.json / .py   生成的装甲数据
tools/
  test.ps1 / test-rule.ps1 / build.ps1        测试与打包
  generate-armor-db-fast.mjs                  GameParams → 装甲库
  refine-side-from-geometry.mjs               几何精修
  generate-unbound-armor-db.mjs               生成 unbound 内联库
  emit-python-armor-db.mjs                    由 JSON 派生 .py
  compare-armor-db.mjs                        升级时新旧库差异审计
  update-armor-db-and-build.ps1               一体化升级入口
docs/
  architecture.md      架构与模块边界
  VERSION_UPDATE.md    版本升级作业指导书
  MOD_TECH_REPORT.md   开发过程技术报告
```

## 致谢

- 原作者 **Fibre** 及 [原仓库](https://github.com/machinemadefibre-bot/14.3-helper)。
- **TTaro_**：ModForge 与 TTaroModUtils，本 mod 的挂载方式依赖它。
- **landaire**：`wows-toolkit` / `wowsunpack`，装甲数据提取的基础。
- **Aslain**：Modpack 管理器生态。
