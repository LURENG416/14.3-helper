## 这是什么

本仓库是 [machinemadefibre-bot/14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper) 的 **fork**，**不是原作**。原作者为 **Fibre**。

本次发布针对 **World of Warships 国服（360）15.11.0 / build 13699747**。

> 如果你玩的是外服或其它版本，请优先使用上游原版。本版装甲数据按国服 15.11 抽取（`meta.realm = CN`），用在其它区服可能数值不符。

## 本版修复

**彻底修复整屏鼠标拦截，同时恢复面板交互。**

`0.6.0_bugfixed_1` 只解决了一半，并引入了新问题：面板拖不动、`CFG` 按钮点不开。**请直接用本版**，`bugfixed_1` 已在 Release 页面标注为存在问题。

### 现象

- 按住 `Ctrl` 时，其它 mod 的悬浮界面不再响应、点不动
- 按 `M` 打开地图后，无法点击设定自动导航

### 真正原因

面板根容器铺满整个屏幕，并且带 `backgroundColor`。

关键点：**带背景绘制的节点即使 alpha 为 0 也参与命中测试**。这层看似全透明的画面实际是一块覆盖全屏的可命中区域，把所有点击都截走了。

### 为什么 `hitTest` 解决不了

`0.6.0_bugfixed_1` 试过把 `hitTest` 设为 `false`，结果适得其反：

| 做法 | 结果 |
| --- | --- |
| 父层 `hitTest = false` | 屏蔽整棵子树，面板拖不动、`CFG` 点不开 |
| 父层 `hitTest = true` | 整层拦截，吞掉全屏点击 |

两个方向都走不通，因为真正的变量是**背景绘制本身**，不是命中开关。

### 修复

根容器只保留宽高，移除 `backgroundColor` 与 `hitTest` 声明，与同样铺满全屏且工作正常的 `TTaroTeamPanel` 保持一致。命中测试交给内部面板、`CFG` 按钮与拖动区各自声明。

视觉背景由内部面板自己的 `contrast_panel` 负责，外观不受影响。

## 包含 0.6.0 的全部改动

### 适配 15.11 客户端

| 指标 | 15.8 | 15.11 |
| --- | --- | --- |
| 舰船数 | 1220 | **1257**（+37） |
| 有侧板 | 1187 | 1223 |
| 有口径 | 1070 | 1103 |
| 有 AP 表 | 968 | 996 |
| 主装实测倾角 | — | **1139** |

新增 37 艘船，含 `Chao_Heng`、`Houston`、`Jiuhua`、`Glorioso`、`Neptunus` 等。1 艘改名：`PASX004_Liberty_modern` → `PXSX004_Liberty_modern`。

### 改用 ModForge 挂载

旧版经 `ModsInstaller` 把入口写进 `battle_elements.xml`，但 Aslain 隐式预装的 **ModForge 每次启动都会从原始文件重建该文件**，只写入自己 manifest 声明的元素。旧入口被覆盖，而 `installed_mods.xml` 的「已安装」记录又让 ModsInstaller 不再补插，面板永不出现。

现改为 `res_mods\ForgeBlueprints\APOvermatchAssistant.xml`，交由 ModForge 挂载。

### 修复启动崩溃

`unbound2` 的 `tf` 元素里，`(text = "-")` / `(text = "+")` 这类运算符字面量会导致客户端启动崩溃（`0xC0000005` / `EmptyWindowWithHideBelow`）。已改为绑定表达式。

### 修复设置面板

| 问题 | 原因 |
| --- | --- |
| 面板空白 | `vblock` 不是有效标签，内部内容整体不渲染 |
| 选项没对齐 | 标签宽度容纳不下中文 |
| 设置是英文 | 标签硬编码，现改为中英切换，**默认中文** |

## 安装

### 前置条件

依赖 **ModForge**，它是 Aslain 管理器的隐式预装组件。曾用 Aslain 装过任意 mod 就已具备。检查游戏目录是否存在：

```
World of Warships\bin\<版本号>\res_mods\PnFMods\ModForge\
```

### 步骤

1. 下载本页附件 `14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip`
2. 原样放入：

```
World of Warships\Aslain_Modpack\Custom_mods
```

3. 打开 Aslain's WoWs Mod Manager，保持原有勾选执行安装
4. 启动游戏，进战斗验证

也可以直接解压覆盖到 `World of Warships\bin\13699747\res_mods\`。

### 从 0.5.x 升级

**先删除旧清单**，否则可能与新挂载重复：

```
bin\13699747\res_mods\PnFMods\ModsInstaller_4_3_1\mods\APOvermatchAssistant.xml
```

## 验证

进战斗锁定敌方非潜艇舰船，屏幕中右侧应出现浮动面板。确认以下四项：

1. 面板可拖动，`CFG` 按钮可点开
2. 按住 `Ctrl` 时其它 mod 的悬浮界面正常响应
3. 按 `M` 打开地图，可点击设定自动导航
4. 无调试信息条

若面板不出现：

1. 检查 `bin\13699747\res_mods\gui\battle_elements.xml` 中 `elementName="OA_APOvermatchAssistant"` 是否有且仅有一处
2. 查看 `World of Warships\profile\python.log`，搜索 `APOvermatchAssistant`，应见：

```
[ModForge] 'APOvermatchAssistant': insert on gui/battle_elements.xml;
```

详细排查步骤见 README。

## 已知限制

- 118 艘船的主装倾角仍为估算值（客户端几何信息不足）
- 部分新船 AP 表为空：`Black_Hornet`、`Halcon`、`Akagi`、`Kronshtadt`、`Musashi`、`Incomparable` 等
- 材质名表固定 255 项；若客户端引入新材质 ID，相关装甲组可能为空
- AP 穿深为确定性近似计算，非客户端真实弹道
- 判断结果保留约 5% 误差余量，`△` 表示临界区间
- 穿深数值按距离分档显示（5 km 一档），瞄准距离变化时数值会跳变而非连续变化

## 授权说明

上游仓库当前**未声明 LICENSE**。本 fork 保留原作者署名与全部提交历史，未移除任何版权标识。若原作者对二次发布有异议，将配合调整或撤下。详见仓库内 `ATTRIBUTION.md`。

## 致谢

- **Fibre** — 原作者
- **TTaro_** — ModForge / TTaroModUtils
- **landaire** — wows-toolkit / wowsunpack
- **Aslain** — Modpack 管理器
- **FreeGiving666** — 上游 issue #1 已完成登录崩溃与 UI 不显示的定位（[issue #1](https://github.com/machinemadefibre-bot/14.3-helper/issues/1)）

## 附件校验

```
文件名：14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip
大小：514.6 KB
```
