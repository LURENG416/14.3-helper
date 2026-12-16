# 14.3-helper 开发技术报告

**主题**：从 15.8 适配到国服 15.11，以及一次持续数小时的面板不显示故障排查
**版本**：0.5.1 → 0.6.0
**日期**：2026-12-15
**基线**：上游 [machinemadefibre-bot/14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper)（作者 Fibre），HEAD `96d9690`

---

## 0. 摘要

本次开发包含三条主线：

1. **数据适配**：把装甲库从 15.8 重建为 15.11 国服数据，舰船 1220 → 1257。
2. **架构迁移**：挂载方式从 ModsInstaller 改为 ModForge blueprint，解决面板消失问题。
3. **交互修复**：修复 unbound2 侧的启动崩溃、设置面板空白、拖动与点击失效、文案中文化。

其中第 2、3 条暴露出 5 个此前未知的 unbound2 行为约束，均已固化为工程规则（见 §5）。

**过程中有一次正式发版被推翻**：`0.6.0_bugfixed_1` 声称修复了全屏鼠标拦截，实际引入了面板无法拖动的新故障，随后由 `0.6.0_bugfixed_2` 取代。根因是根容器的 `backgroundColor`（带背景绘制的节点即使 alpha=0 也参与命中），而 `hitTest` 在其中完全是个伪变量。完整复盘见 §3——**这是本次最有价值的经验**。

> **重要提示**：上述第 2、3 条的核心结论，**在项目 issue #1 中已被完整报告并给出可用修复方案**。本次开发因未先查阅 issue，重复了这部分排查。详见 §6.3。

---

## 1. 数据适配

### 1.1 工具链

`wowsunpack 0.47.1`（cargo 从 crates.io 安装，git 源在当前网络不可达）：

```powershell
cargo install wowsunpack --version 0.47.1 --locked --root tools/wowsunpack-git
```

### 1.2 必须走完整三步，不能只跑生成器

这是本次第一个教训。只跑 `generate-armor-db-fast.mjs` 会导致 **79 艘船丢失侧板**、全部 1257 艘的主装倾角退化为 `{min:0, max:0, estimated:true}` —— 数字还在，但全错且不报错。

正确顺序：

| 步骤 | 脚本 | 作用 |
| --- | --- | --- |
| 1 | `generate-armor-db-fast.mjs` | GameParams → 装甲/主炮 |
| 2 | `normalize-deck-values.mjs` | 归一化甲板/侧板代表值 |
| 3 | `refine-side-from-geometry.mjs` | **从 `.geometry` 模型重算**侧板、主装倾角、艏艉、甲板、延伸带 |

精修效果的关键指标：`mainBelt.inclinationDeg.estimated == false` 的船数。精修后 1139/1257，不精修则 0/1257。

### 1.3 几何文件的解包陷阱

```powershell
wowsunpack --game-dir <GAME> extract --flatten --strip-prefix `
  -o build/scratch/ship_geometry_flat "/content/gameplay/*/ship/**/*.geometry"
```

**glob 必须带前导斜杠**。包内路径形如 `/content/...`，省略斜杠会静默写出 0 个文件且退出码为 0。实测解出 7590 个文件、耗时约 108 秒。

### 1.4 realm 静默回落

360 国服没有 `currentrealm.txt`，`getRealm()` 回落 `ASIA`。若用 `--id CN` 抽 GameParams 却忘记传 `--realm CN`，数据正确但元数据写成 ASIA。

`wowsunpack game-params --print-ids` 可列出该客户端支持的顶级 id：
`ASIA CLANST CN EU LOC NA PS PT RU ST TST XBOX`

### 1.5 三副本同步

| 文件 | 角色 |
| --- | --- |
| `data/armor_overmatch.json` | 源 |
| `data/armor_overmatch.py` | 游戏内加载（ModsAPI 屏蔽 `json` 模块） |
| `APOvermatchAssistant.unbound` | 内联 `OA_ARMOR_DB` |

**陷阱**：几何精修是**原地改 JSON**，不会重派 `.py`。`tools/test.ps1` 只校验 JSON 与 unbound 的 build 号一致性，**拦不住 `.py` 陈旧**。为此新增 `tools/emit-python-armor-db.mjs` 补上该缺口。

### 1.6 结果

| 指标 | 15.8 | 15.11 |
| --- | --- | --- |
| 舰船数 | 1220 | 1257（+37） |
| 有侧板 | 1187 | 1223 |
| 有口径 | 1070 | 1103 |
| 有 AP 表 | 968 | 996 |
| AP 覆盖率 | 90.5% | 90.3%（闸门 40%） |
| 主装实测倾角 | — | 1139 |

新增 37 艘，含 `PZSC919_Chao_Heng`、`PASC738_Houston`、`PZSB710_Jiuhua` 等。移除 1 艘：`PASX004_Liberty_modern` → 改名 `PXSX004_Liberty_modern`。

新增工具 `tools/compare-armor-db.mjs` 用于升级审计：输出覆盖率变化、新增/移除舰船、装甲与主炮变更清单；覆盖率跌破 40% 或有船被移除时以非零码退出。

---

## 2. 架构迁移：为什么改用 ModForge

### 2.1 现象

面板在港口和战斗中都不显示，但 mod 安装日志显示成功（`successfully installed`），Python 侧零异常。

### 2.2 根因

用户机器上存在**两套 mod 管理器**：

| | mod 清单目录 | 输出文件 |
| --- | --- | --- |
| ModForge v1.2.0 | `gui/unbound/mods/`（180 个 xml）+ `ForgeBlueprints/` | `gui/battle_elements.xml`、`gui/uss_settings.xml` |
| ModsInstaller v4.3.1 | `PnFMods/ModsInstaller_4_3_1/mods/` | 同上 |

关键事实：**ModForge 是 Aslain 管理器隐式预装的**（`aslain_installed.xml` 中 `_implicit` 包的 `Implicit_modforge_*.zip`，38 个文件），不是用户主动安装。

`ModForge/Manifest.py:12` 定义 `BATTLE_ELEMENTS = 'gui/battle_elements.xml'`，`:503` 将其设为 BuildSpec 输出。每次启动从 pristine（24 元素）重建，只写入自己 manifest 声明的元素。

于是形成死锁：

1. ModsInstaller 把 `OA_APOvermatchAssistant` 插入 `battle_elements.xml`
2. 下次启动 ModForge 重建该文件，插入被抹掉
3. `installed_mods.xml` 里已有记录 → ModsInstaller 判定「已安装」，不再补插
4. 面板永不出现

### 2.3 决定性实验

| 实验 | 结果 |
| --- | --- |
| 装我们的 mod | 崩溃 / 面板不显示 |
| 移除我们的 mod，纯 ModForge 环境 | **正常进港口** |

由此确认责任在本包的挂载方式，而非环境或版本。

### 2.4 迁移做法

新增 `src/res_mods/ForgeBlueprints/APOvermatchAssistant.xml`：

```xml
<mod name="APOvermatchAssistant" version="0.6.0" priority="0">
  <requires installer="&gt;=1.0.0"/>
  <ubMountInBattle unbound="2"
                   rootElementId="OA_APOvermatchAssistant"
                   name="unbound2APOvermatchAssistant"
                   hitTest="true"
                   after="MainHud"/>
</mod>
```

**关键约束**：`rootElementId` 必须与 `.unbound` 中 `(def element ...)` 的名字**完全一致**。写成 `APOvermatchAssistant` 时 ModForge 报错并**静默跳过挂载**：

```
element 'unbound2APOvermatchAssistant' elementName='APOvermatchAssistant'
matches no (def element ...) under gui/unbound2/
```

同时删除 `PnFMods/ModsInstaller_4_3_1/mods/APOvermatchAssistant.xml`，避免两套都插同一元素。

`.unbound` 文件置于 `gui/unbound2/PnFMods/` 即被自动发现，无需声明。

---

## 3. 全屏拦截：hitTest 是伪变量，backgroundColor 才是根因

本次耗时最长的坑。它前后经历两次错误修复、一个正式发版（`bugfixed_1`）被推翻，才找到真正原因。值得完整记录。

### 3.1 两层相互矛盾的故障

症状有两个，且会互相排斥：

| 症状 | 触发条件 |
| --- | --- |
| A. 其它 mod 悬浮界面不响应、`M` 键地图无法点选 | 根容器拦截全屏点击 |
| B. 面板拖不动、`CFG` 按钮点不开 | 根容器关闭命中导致子树被屏蔽 |

修 A 必坏 B，修 B 必坏 A。

### 3.2 `hitTest` 的真实语义

**父元素 `hitTest = false` 会屏蔽整棵子树**，子元素自己声明的 `hitTest = true` 也救不回来。

这意味着 `hitTest` 在两个方向上都是死路：

| 尝试 | 结果 |
| --- | --- |
| blueprint `hitTest="false"` | 症状 B（拖动与 CFG 全失效） |
| 根元素 `(bind hitTest "!isPositionLocked")` | 一开锁定，设置面板点不动 |
| 根元素 `(hitTest = false)` | 症状 B，子树全废 |
| 根元素 `(hitTest = true)` | 症状 A 复发（吞掉全屏点击） |

### 3.3 真正的根因

根容器带 `backgroundColor = 0x00FFFFFF`。

**带背景绘制的节点即使 alpha = 0 也参与命中测试。** 铺满屏幕的“全透明”背景构成一块面积等于屏幕的可命中区域，把所有点击都截走。

`0x00FFFFFF` 在观感上完全不可见，因此这个原因极难靠观察发现——它看起来只是“设了个透明色”，实际是“铺了一层全屏拦截面”。

### 3.4 正确解法

根容器**只保留宽高**，移除 `backgroundColor` 与 `hitTest` 声明：

```
(style
    (bind width "stageWidth")
    (bind height "stageHeight")
)
```

命中测试交给内部真正可见的元素各自声明。视觉背景由内部面板自己的 `contrast_panel` 负责，外观不受影响。

### 3.5 判定依据：与被验证的同类实现对照

逐个对比已安装 mod 的根元素后，发现 **`TTaroTeamPanel` 是唯一同样铺满全屏且工作正常的**：

| 元素 | 铺满全屏 | backgroundColor | hitTest |
| --- | --- | --- | --- |
| TTaroTeamPanel | ✓ | **无** | **无** |
| TTaroMinimap | ✗ | 无 | 无 |
| BuildViewer | ✗ | 无 | 无 |
| 本 mod（修复前） | ✓ | **`0x00FFFFFF`** | 反复调 |

规律很清晰：**没有任何一个正常工作的 mod 在根元素上声明 `backgroundColor`**。我们多出来的这一行就是故障源。

### 3.6 为什么走了这么多弯路

**错误一：把注释当结论。** `TTaroMinimap` 有一段注释写「父层关闭后 map content 仍保有自己的 hit-testing」。我据此认为可以安全关闭根元素，但那段注释说的是**它的内部 block 在根元素不设 hitTest 的前提下**保持独立，而不是“父层 false 不会影响子树”。我漏看了它根元素根本没有 hitTest 声明这个前提。

**错误二：在错误的维度上反复调整。** 我一直在“要不要拦截鼠标”这个开关上找平衡，从未怀疑“这层为什么可被命中”。四个组合都试遍了，也没想到去看 `backgroundColor`。

**错误三：把“没验证到”当成“没问题”。** `bugfixed_1` 发布时我明确写过“这一点没在 15.11 实测过”，仍标了 bugfixed 并发布。事实是它引入了更严重的交互失效。**已知未验证的风险不应带进 release。**

**教训**：排查渲染/交互类问题时，**先做正交对比**（找出同类的、工作正常的实现，逐字段 diff 根元素），比在单一变量上试错快得多。本次只要一开始就做这张 3.5 的对照表，根因几分钟内就能浮出来。

---

## 4. 会导致启动崩溃的 unbound2 语法

崩溃签名统一为 `0xC0000005`（访问违例），`ui_context: EmptyWindowWithHideBelow`。

### 4.1 运算符字面量作静态文本

```
(text = "-")   → 崩溃
(text = "+")   → 崩溃
(text = "CFG") → 安全
(text = "M")   → 安全
```

差别在字符是否为运算符。推测 unbound 的表达式解析器把 `-`/`+` 当作运算符而非字符串内容。

修法：改用绑定表达式 `(bind text "'-'")`。

### 4.2 `vblock` 不是有效标签

已安装的 30+ 个 unbound mod 中，仅用 `block`（180 次）和 `hblock`（29 次），**无人使用 `vblock`**。使用后不报错，但内部内容整体不渲染 —— 表现为设置面板只剩背景板、一片空白。

修法：`vblock` → `block`。

### 4.3 中文直接作参数值

```
(var x:str = "isZh ? '语言' : 'Lang'")        ← 安全（在 scope 内 var 声明）
_label="isZh ? '语言' : 'Lang'"              ← 崩溃（直接作参数）
```

修法：在 `scope` 内先用 `var` 声明，再传变量名。

### 4.4 文件换行符

Python 在 Windows 上写文件会产生混合 CRLF/LF。本次出现 1208 个 CRLF 混入 3779 个 LF，导致解析崩溃，且表现为**全新的 callstack hash**，容易误判为代码问题。

---

## 5. 工程规则（已固化）

### 5.1 修改 `.unbound` 后的强制校验

```python
b = open(p, 'rb').read()
assert b.count(b'\r\n') == 0          # 纯 LF
# 括号配平
depth = 0
for ch in b.decode('utf-8'):
    if ch == '(': depth += 1
    elif ch == ')':
        depth -= 1
        assert depth >= 0
assert depth == 0
# 每行中文都在引号内
```

写文件一律用 `open(p, 'w', encoding='utf-8', newline='\n')`。

### 5.2 版本号一致性

`MOD_VERSION`、blueprint 的 `version`、`test.ps1` 的断言三处必须同步。`test.ps1` 已改为校验 blueprint 字段（`rootElementId`/`name`/`after`/`unbound`），替代原先的 ModsInstaller 清单校验。

### 5.3 git 卫生

- 仓库存 LF，工作区为 CRLF 且无 `.gitattributes`。用 `sed -i` 或部分编辑器改文件会造成整文件 diff 假象（曾出现 374 行改动实际只改 5 行）。提交前对改动文件做 `\r\n → \n` 归一化。
- 首次 `git status` 可能因 stat 缓存陈旧把全仓报成 modified，`git update-index --refresh` 可解。
- `Reports/`（游戏崩溃报告）已加入 `.gitignore`。

---

## 6. 排查方法论复盘

### 6.1 有效的做法

**用移除法确定责任归属**。把 mod 完全移除后游戏正常，是最干净的归因手段，一次就排除了「环境问题」「版本问题」「其它 mod 冲突」等大量猜测。

**二分时保持单一变量**。把 680KB 文件逐段缩小到 37 行的 stub，确认框架层无问题，再反向加回内容。

### 6.2 走过的弯路

| 错误假设 | 证伪方式 | 代价 |
| --- | --- | --- |
| 528KB 字典体积压垮解析器 | 字典缩到 0 仍崩溃 | 1 轮 |
| 数据体积问题 | 同上 | — |
| 元素定义内容问题 | stub 逐步加回到单元素仍崩溃 | 3 轮 |
| `createParamsForAllShipsInBattle` 调用 | TTaroMinimap 等 mod 同样调用且正常 | 1 轮 |
| **全屏拦截靠 `hitTest` 开关解决** | 四个组合全试遍，A/B 症状必然互斥 | 2 个发版 + 4 轮 |
| 根元素 `hitTest=false` 可让子元素独立生效 | `bugfixed_1` 实测面板拖不动 | 1 个废弃版本 |

**最严重的一次失误**：枚举元素定义时正则写成 `OA_[A-Za-z_0-9]+`，**漏掉了 `APOA_` 前缀**，导致 `APOA_DraggableElement`（6900 字符，全文件最复杂元素）在好几轮里一直混在「干净」基线中而我未察觉。这使前期二分结论的可信度打了折扣。

**第二严重的失误**：在 `hitTest` 这个伪变量上反复试错，始终没有问「这层为什么可被命中」。真因是 `backgroundColor`——只需做一次同类实现的根元素字段对照（§3.5）就能发现。当时 `TTaroTeamPanel` 就在机器上、同样铺满全屏、工作正常，我却没有第一时间 diff 它。

### 6.2.1 一个可复用的排查手法：正交对照

渲染/交互类问题优先用**同类实现的字段对照**，而不是在同一变量上试错：

1. 列出所有工作正常的同类实现（本例：已安装的 unbound2 mod）
2. 找出其中与本例条件最接近的（本例：同样铺满全屏的 `TTaroTeamPanel`）
3. 逐字段 diff 根元素声明
4. 多出来的那个字段就是嫌疑

本例中，四个 mod 的根元素**没有一个声明 `backgroundColor`**，而我们多了一行。这一步在问题出现当天就能定位，实际却绕了整晚。

### 6.3 最大的失误：没有先查 issue

本次全部排查工作，**在项目 issue 里已经被完整回答过**。

上游仓库只有一条 issue（#1，2026-09-30，作者 FreeGiving666）：

> **在 WWS15.8下v0.5.1登录崩溃，已定位到一个UI问题并找到可用修复**

报告者已经完成了最小化二分，结论与本报告 §2、§4 高度重合：

| 问题 | issue #1 的结论 | 本报告独立得到的结论 | 一致性 |
| --- | --- | --- | --- |
| 登录崩溃 | `OA_SettingsMinusButton` 中的 `tf` 块 | 同（`(text = "-")` / `(text = "+")`） | ✅ 一致 |
| 战斗 UI 不显示 | 旧 `ModsInstaller_4_3_1` 无法可靠保留 `battle_elements.xml` 入口，应改用 `ForgeBlueprints` + ModForge | 同 | ✅ 一致 |
| `draggable.unbound` | 非崩溃必要条件，但最终包未再打包 | 未处理 | ⚠️ 差异 |

issue 甚至给出了可直接使用的 `02_APOvermatchAssistant_ForgeBlueprint.xml`。

**这意味着**：如果开工前先读 issue，可以省去 §2、§3、§4 中绝大部分试错过程（约四轮 hitTest 反复、三轮 stub 二分、以及 `vblock`/CRLF 的误判）。

### 6.4 与 issue #1 的两处技术分歧

**（1）`bind text` 是否足够**

issue 报告者在 15.8 实测：

| 尝试 | 15.8 结果 |
| --- | --- |
| 保留 style，删 `tf` + `dispatch` | 正常 |
| 安全 style，保留原 `tf` | 崩溃 |
| 删 `dispatch`，保留 style + `tf` | 崩溃 |
| 元素/事件改名 | 仍崩溃 |
| 文本 `"-"` 改 Unicode `−` | 仍崩溃 |
| **固定文本改成 `bind text`** | **仍崩溃** |
| **删除整个 `tf`，保留 style + `dispatch`** | **正常**（issue 采用的方案） |

而本次在 **15.11** 上把 `(text = "-")` 改为 `(bind text "'-'")` 后，实测可正常进入游戏与战斗。

**结论不一致的原因是客户端版本差异**：15.8 下 `bind text` 不足以规避，15.11 下可以。报告者建议的「删除整个 `tf`」在 15.8 是唯一可行解，但在 15.11 上会丢失按钮的 `-` / `+` 显示。

**当前决策：保留 `bind text` 方案（15.11 实测通过），暂不改为删 `tf`。** 若后续在 15.11 复现崩溃，应优先尝试 issue 的删 `tf` 方案。

**（2）`draggable.unbound` 是否打包**

issue 的最终验证包未包含 `res_mods/gui/unbound2/mods/draggable.unbound`。本分支**仍然打包**该文件（`build.ps1` 会拷入，`test.ps1` 也把它列为必需条目）。

未验证移除后的影响，属已知差异。当前 15.11 环境下拖动功能正常，暂不调整。

### 6.5 教训

**先查 issue，再读代码**。对已有项目做二次开发时，issue 区是**成本最低、信息密度最高**的调研入口。本次跳过这一步，直接进入代码级排查，导致重复解决了一个已经有人花大量精力定位并给出方案的问题。

正确顺序应当是：

1. 读 README / docs（了解设计意图）
2. **读全部 issue 与 PR（了解已知缺陷与社区方案）**
3. 读 issue 附件（可能已有可直接使用的补丁）
4. 最后才是代码级排查

issue #1 的评论（LURENG416，2026-12-15）也印证了这一点：

> 下次这种冷门mod修复麻烦在其他渠道放个链接（这项目的star还是我点的结果没看到），这下白忙活了

**其他经验**：

**先确认基础语义，再做二分**。`hitTest` 是否继承、`vblock` 是否为有效标签、父级尺寸如何影响子元素 —— 这些是「平台事实」，应当先查文档/对照工作正常的 mod，而不是靠在业务代码上试错。

**优先与工作正常的同类实现对照**。`TTaroMinimap`、`BuildViewer`、`TTaroTeamPanel` 是现成的、在当前客户端上运行的参照物，它们的 `ForgeBlueprints` + `.unbound` 结构直接给出了正确答案。

---

## 7. 遗留问题

| 项 | 状态 |
| --- | --- |
| `ModsInstaller_4_3_1` 是否仍是当前 Aslain 版本 | 未验证，不影响 ModForge 路线 |
| 材质名表固定 255 项（硬编码于 `generate-armor-db.ps1`） | 若 15.11 引入新材质 ID，会变成 `unknown_<id>` 并被分类正则静默丢弃。`compare-armor-db.mjs` 的 armor changed 列表未见「某组变空」的异常形态，属反证而非正面确认 |
| 6 艘新船 AP 表为空 | `Black_Hornet`、`Halcon`、`Akagi` 等，未逐一查明是原始数据缺失还是生成器未匹配 |
| 118 艘主装倾角仍为估算值 | 客户端几何信息不足 |
| 上游未声明 LICENSE | 发布 fork 时已显著标注非原作，保留原作者署名 |
| `OA_SettingsMinusButton` / `PlusButton` 的 `tf` 未按 issue #1 删除 | 15.11 上 `bind text` 实测可用，故保留按钮 `-`/`+` 显示。若复现崩溃应改用 issue 的删 `tf` 方案（见 §6.4） |
| 仍打包 `gui/unbound2/mods/draggable.unbound` | issue #1 的验证包未包含此文件；未验证移除影响，当前拖动正常（见 §6.4） |
| issue #1 至今 open | 本分支的修复与其结论一致，可考虑在其下回复说明 15.11 已适配 |
| `0.6.0_bugfixed_1` 的 Release 保留未删 | 已在 Release 页顶部加醒目警告并指向 `bugfixed_2`，README 与 Release 说明也如实记录其缺陷。保留历史便于追溯，不建议删除 |
| 穿深按 5 km 分档显示 | 曾尝试线性插值，因会引入不存在的数值（8 km 显示 383.9 mm，而该值不来自任何真实采样点）被否决。分档跳变属可接受行为，非缺陷 |

---

## 8. 变更清单

| 文件 | 变更 |
| --- | --- |
| `overmatch_constants.py` | `TARGET_GAME_VERSION` → `15.11`；`MOD_VERSION` → `0.6.0` |
| `data/armor_overmatch.json` / `.py` | 重生成，`gameBuild=13699747`，`realm=CN` |
| `gui/unbound2/PnFMods/APOvermatchAssistant.unbound` | 内联库重生成；**根元素仅保留宽高**（移除 `backgroundColor` 与 `hitTest`，见 §3）；`(text="-")` → `(bind text)`；`vblock` → `block`；设置标签中文化；对齐与定位调整 |
| `ForgeBlueprints/APOvermatchAssistant.xml` | **新增** |
| `PnFMods/ModsInstaller_4_3_1/mods/APOvermatchAssistant.xml` | **删除** |
| `tools/emit-python-armor-db.mjs` | **新增**（补 `.py` 不重新派生的缺口） |
| `tools/compare-armor-db.mjs` | **新增**（升级差异审计） |
| `tools/test.ps1` | 版本断言 → 15.11 / 0.6.0_bugfixed_2；校验点从 ModsInstaller 改为 blueprint |
| `README.md` / `README.en.md` | 重写：fork 声明、15.11 国服标注、ModForge 安装与排查流程、更新记录 |
| `docs/RELEASE_0.6.0_*.md` | 发布说明归档（`bugfixed_1` 含问题警告） |
| `ATTRIBUTION.md` | **新增**（上游来源、版权保留、第三方组件） |
| `.gitattributes` | **新增**：强制 `.unbound`/`.xml`/`.py` 等为 LF，避免 `core.autocrlf=true` 把 unbound 转成 CRLF 导致启动崩溃 |
| `.gitignore` | 加入 `Reports/` |

**版本历程**：

| 版本 | 内容 | 状态 |
| --- | --- | --- |
| `0.6.0` | 15.11 数据、ModForge 迁移、启动崩溃与设置面板修复 | 已被取代 |
| `0.6.0_bugfixed_1` | 首次尝试修全屏拦截，误用 `hitTest=false`，导致面板拖不动 | **存在问题，Release 页已标注警告** |
| `0.6.0_bugfixed_2` | 移除根容器 `backgroundColor`，彻底修复 | 当前 Latest |

**主要提交**：`dce2f48`（15.11 数据）、`05c9c96`（realm 修正）、`dc4c383`（ModForge 迁移）、`15c3774`（0.6.0 发版）、`f50e7ac`（bugfixed_1）、`2432bde`（bugfixed_2）、`dbc138a`（bugfixed_1 警告标注）
