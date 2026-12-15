# 授权与来源说明

## 上游来源

本仓库是以下项目的 fork：

- **项目**：[14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper)
- **原作者**：Fibre
- **上游状态**：截至本分支创建时，上游仓库**未声明任何 LICENSE**（GitHub API `license: null`，仓库内无 LICENSE / COPYING 文件）

本分支**不是**原作者维护的版本，也不代表原作者意见。

## 本 fork 的工作

本分支在上游 `96d9690`（15.8 装甲数据）基础上做了以下改动：

1. 适配 World of Warships 国服（360）15.11.0 / build 13699747
2. 重新抽取并生成 15.11 装甲数据库（1220 → 1257 艘）
3. 挂载方式从 ModsInstaller 改为 ModForge blueprint，修复面板不显示
4. 修复 unbound2 侧的启动崩溃（运算符字面量）、设置面板空白（`vblock`）、拖动与点击失效（`hitTest` 继承）
5. 设置面板中文化
6. 补充工具：`compare-armor-db.mjs`（升级审计）、`emit-python-armor-db.mjs`（派生 .py）

## 版权保留

- 原作者 **Fibre** 的全部署名与历史提交均完整保留（`git log` 可见）
- 原始代码中无版权标识被移除或篡改
- 源文件头部的既有注释保持原样

## 已知不确定性

由于上游未声明许可证，本 fork 的法律地位存在不确定性。本分支采取的处理：

1. **显著标注非原作**：README 顶部、Release 说明均明确说明来源与原作者
2. **不做商业使用**：不发布到付费渠道
3. **配合撤下**：若原作者提出异议，将立即调整或删除本分支

如果你打算在自己的项目中使用本项目代码，建议先自行联系原作者确认授权。

## 第三方组件

| 组件 | 作者 | 用途 | 授权 |
| --- | --- | --- | --- |
| ModForge / TTaroModUtils | TTaro_ | mod 挂载框架（由 Aslain 隐式分发，不随本包分发） | 未在本仓库内 |
| wows-toolkit / wowsunpack | landaire | 装甲数据提取工具（仅开发期使用，不随包分发） | MIT |
| Aslain's WoWs Mod Manager | Aslain | 打包分发渠道 | 第三方 |

本发布包内**仅包含** 14.3-helper 自身的 mod 文件，不包含上述第三方组件。

## 游戏资产

装甲数据（`armor_overmatch.json` / `.py` / unbound 内联库）由客户端 `GameParams` 与模型几何提取，属游戏数据衍生。请遵守游戏服务条款，本 mod 不注入游戏进程、不提供自动瞄准、不显示隐藏敌人。
