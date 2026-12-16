# 14.3-helper (CN 15.11 port)

[中文](README.md)

`14.3-helper` is an in-battle UI mod for World of Warships. It reads your selected shell, locked target, ship data, and the local armor database, then shows whether that shell can overmatch or penetrate key armor areas.

> **Current version: `0.6.0_bugfixed_1`, built for World of Warships CN (360) 15.11.0 / build `13699747`**
>
> This repository is derived from [machinemadefibre-bot/14.3-helper](https://github.com/machinemadefibre-bot/14.3-helper) and **is not the original project**. The original author is **Fibre**. See "About this fork" below.

## About this fork

This is a **fork**, not a version maintained by the original author.

| | |
| --- | --- |
| Upstream | <https://github.com/machinemadefibre-bot/14.3-helper> |
| Original author | Fibre |
| Work in this fork | CN 15.11 client port; switched to a ModForge blueprint mount; fixed launch crashes and the settings panel; regenerated 15.11 armor data |
| Target client | **CN (360)** 15.11.0 / build `13699747` |

**Please differentiate**: if you play on another region or client version, prefer the upstream release. The armor data here was extracted from the CN 15.11 client with `meta.realm = CN`; values may not match other regions.

**Licensing**: upstream declares no LICENSE at this time. This fork keeps the original author's attribution and the full commit history, and removes no copyright notices. If the original author objects to redistribution, this branch will be adjusted or taken down.

## Features

- AP overmatch: checks `caliber / 14.3` first. If AP overmatches, it is treated as a penetration.
- AP penetration: when overmatch does not apply, the mod uses unpacked AP shell parameters and a precomputed penetration table, combined with current range, impact angle, target relative heading, belt inclination, and belt heading-angle range.
- Main-belt angle: when the target is locked and visible, the mod reads own and target `mapPosition.position/yaw` and calculates the target relative heading in real time.
- Main-belt data: battleships, cruisers, carriers, and similar ships use extracted main-belt thickness and inclination ranges. Missing main-belt data falls back to side plating as an estimate. Destroyers use side plating as the main belt for AP checks when they have no separate belt.
- Submarine targets: the panel is hidden when the locked target is a submarine.
- HE / SAP: checks penetration with the current shell penetration value.
- `My gun` / `Enemy gun`: `My gun` checks your selected shell against the target. `Enemy gun` checks whether the target ship's main guns can threaten your armor.
- `Enemy gun` mode rules: target SAP is preferred when available. Without SAP, target guns below `283 mm` use HE penetration, while `283 mm` and larger guns use AP overmatch.
- AP display rules: depending on AP impact angle and relative heading, the panel narrows the rows to the currently relevant deck/side, main belt, or bow/stern and extended-belt overmatch checks.
- Result symbols: `√` means penetrates, `×` means does not penetrate, `△` means borderline or mixed, and `?` means missing data.
- AP uncertainty band: penetration checks keep about a `5%` margin so fitted formula edge cases are not shown as overly certain.
- Panel text: main text stays fixed white, with `ATK` / `DEF` for outgoing and incoming views. Result symbols remain compact and color-coded.
- Chinese and English UI text. The language setting is shown as `ZH` / `EN`.
- Supports dragging, scale, position lock, position reset, background opacity, and an off-by-default loaded/debug indicator.

The mod only reads current in-battle target data, current shell data, and a local database. It does not provide aim assist, does not reveal hidden enemies, and does not inject into the game process.

## In-Game Settings

In battle, the floating helper has a small `CFG` button on its left side. Click it to open the built-in `14.3-helper` settings page. This entry does not depend on TTaro, so the main panel should still render if TTaro files are missing or overwritten by another mod.

Available settings:

- Language: `ZH` / `EN`
- Display mode: `My gun` / `Enemy gun`
- Alt temporary switch: hold Alt to invert the current display mode without changing the saved default
- UI scale
- Drag lock
- Reset position
- Background opacity
- Loaded/debug indicator: off by default, useful only when diagnosing "mod not loaded" versus "no usable target"

If the top-left TTaro settings panel is visible, `14.3-helper` can also be selected there.

## Installation

### Prerequisite

This mod runs on **ModForge**. It ships as an implicit component of the Aslain manager (`Implicit_modforge`), so if you have ever installed any mod through Aslain's Mod Manager you already have it.

Check your game folder for:

```text
World of Warships\bin\<build>\res_mods\PnFMods\ModForge\
World of Warships\bin\<build>\res_mods\gui\unbound\mods\
```

If neither exists, install any Aslain mod once, or obtain ModForge separately.

### Option 1: Aslain Custom_mods (recommended)

1. Download `14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip` from Releases.
2. Put the zip verbatim into:

```text
World of Warships\Aslain_Modpack\Custom_mods
```

3. Open **Aslain's WoWs Mod Manager**, keep any selection (or your usual one), and run the install.
4. Start the game and enter a battle to verify.

The zip starts at `res_mods\...`, and the manager unpacks it into the correct `bin\<build>\res_mods`.

### Option 2: Manual extraction

Extract the zip straight into:

```text
World of Warships\bin\13699747\res_mods\
```

After extraction these must exist:

```text
bin\13699747\res_mods\ForgeBlueprints\APOvermatchAssistant.xml
bin\13699747\res_mods\gui\unbound2\PnFMods\APOvermatchAssistant.unbound
bin\13699747\res_mods\PnFMods\APOvermatchAssistant\Main.py
bin\13699747\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.py
... (remaining overmatch_*.py and data/armor_overmatch.json)
```

On startup ModForge scans `ForgeBlueprints\` and mounts `OA_APOvermatchAssistant` into `gui\battle_elements.xml` right after `MainHud`.

### Verifying the install

In battle, lock an enemy non-submarine ship; the floating panel should appear on the right-center of the screen. If not, check in order:

1. **Files present** — confirm the four paths listed above.
2. **Mount applied** — open `bin\<build>\res_mods\gui\battle_elements.xml` and search for `elementName="OA_APOvermatchAssistant"`. There should be **exactly one** matching `<element>`.
3. **ModForge recognised it** — open `World of Warships\profile\python.log` and search `APOvermatchAssistant`. Expected:

```text
[ModForge] NN. APOvermatchAssistant 0.6.0 (priority 0)
[ModForge] 'APOvermatchAssistant': insert on gui/battle_elements.xml;
```

This error means the blueprint's `rootElementId` does not match the `(def element ...)` name in the `.unbound` file:

```text
element 'unbound2APOvermatchAssistant' elementName='...' matches no (def element ...) under gui/unbound2/
```

4. **Conflicts** — inspect ModForge's `done in ... installed=...` summary and ensure `conflicts=` is zero.

### Uninstall

Delete these three items; other mods are unaffected:

```text
bin\<build>\res_mods\ForgeBlueprints\APOvermatchAssistant.xml
bin\<build>\res_mods\gui\unbound2\PnFMods\APOvermatchAssistant.unbound
bin\<build>\res_mods\PnFMods\APOvermatchAssistant\
```

The entry in `gui\battle_elements.xml` is cleaned up automatically by ModForge on the next start.

## Difference from older installs (important)

`0.5.x` and earlier used the **ModsInstaller** route, writing the mount entry under `PnFMods\ModsInstaller_4_3_1\mods\`. From `0.6.0` the mod uses a **ModForge blueprint**.

The reason: ModForge rebuilds `gui\battle_elements.xml` from the pristine file on every boot and only writes elements declared by its own manifests. The old route got overwritten, and the `installed_mods.xml` record made ModsInstaller believe it was already installed so it never re-added the entry — the panel never appeared.

If you previously installed `0.5.x`, delete the old `PnFMods\ModsInstaller_4_3_1\mods\APOvermatchAssistant.xml` before installing the new version.

## Changelog

### 0.6.0_bugfixed_2

Fully fixes the screen-wide mouse interception while restoring panel interaction. `bugfixed_1` only solved half the problem and introduced a new one; use this build instead.

- **Symptom**: holding `Ctrl` stopped other mods' hover panels from responding, and clicking the map opened with `M` did not set an auto-navigation waypoint.
- **Real cause**: the panel root container spanned the entire screen and carried a `backgroundColor`. **A node with background drawing takes part in hit testing even at alpha 0**, so this invisible full-screen surface swallowed every click.
- **Fix**: the root container keeps only width and height; the `backgroundColor` and `hitTest` declarations are gone, matching `TTaroTeamPanel` which also spans the screen and works correctly. Hit testing is left to the inner panel, the `CFG` button and the drag area.
- **Also**: turned off a debug indicator that had been left enabled.

> `hitTest` cannot solve this: setting it `false` on the parent disables the whole subtree (the panel cannot be dragged and `CFG` stops responding), while `true` keeps the full-screen interception. The background drawing itself has to go.

### 0.6.0_bugfixed_1

First attempt at fixing the screen-wide mouse interception, but it made the panel undraggable and the `CFG` button unresponsive. Superseded by `bugfixed_2`.

- The decision at the time was to set `hitTest = false` on both the root container and the mount wrapper, which in practice disabled the entire subtree.
- If you are on this build, upgrade to `bugfixed_2`.

### 0.6.0

First CN 15.11 release: rebuilt armor database (1257 ships), switched to a ModForge blueprint mount, fixed the launch crash and the settings panel.

## Build

Run the full test entrypoint:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\test.ps1
```

Run only the armor-rule regression suite:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\test-rule.ps1
```

Build the Aslain package:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1
```

The build script prompts for the game patch suffix. Press Enter to use the project target game version `15.11`, or pass it explicitly:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1 -PatchVersion 15.11
```

Example output:

```text
dist\14.3-helper_v0.6.0_bugfixed_2_Aslain-patch15.11.zip
```

To build and copy the exact package into Aslain `Custom_mods` in one step:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\build.ps1 -PatchVersion 15.11 -AslainCustomModsDir "S:\SteamLibrary\steamapps\common\World of Warships\Aslain_Modpack\Custom_mods"
```

## Updating Armor Data

Armor data lives in:

```text
src\res_mods\PnFMods\APOvermatchAssistant\data\armor_overmatch.json
```

Use the unified update entry for normal game-version refreshes:

```text
tools\update-armor-db-and-build.exe
```

Double-click it to open a command window. The menu includes:

- Update the database and build a zip
- Manually edit armor data
- Extract and analyze main belts
- Exit

The update workflow:

1. Generates a candidate database from the current game version.
2. Extracts AP shell parameters, HE/SAP penetration, armor thickness, main-belt inclination, and belt heading-angle ranges.
3. Prints added, removed, and changed ships/fields.
4. Waits for `Y` / `N` confirmation.
5. Replaces the current database only after `Y`, backing up the old database to `tools\armor_snapshots`.
6. Syncs the Python database and the embedded Unbound database.
7. Runs tests.
8. Builds the package into `dist`.

Type `N` if you only want to inspect the diff. The candidate database and diff files remain under:

```text
build\armor-update
```

Run the PowerShell workflow directly when you need custom arguments. For example, to reuse an existing GameParams JSON:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\update-armor-db-and-build.ps1 -GameParamsJson "C:\tmp\GameParams_ASIA.json"
```

The lower-level report script is `tools\update-armor-db.ps1`. Without `-Apply`, it only writes a report. With `-Apply`, it replaces the database. `-ExtractGameParams` extracts fresh data from game files and can use a lot of memory, so reserve it for game-version refreshes.

## Accuracy Notice

AP penetration uses unpacked AP shell parameters and an empirical formula to generate an approximate penetration table for fast in-battle checks. It is not an official pixel-perfect replay of the game ballistics system.

The armor database combines automatic extraction, geometry filtering, main-belt angle analysis, and manual correction rules. Complex layouts can still be wrong, especially segmented main belts, curved armor belts, turtleback armor, internal armor, turrets, local deck plates, underwater hit paths, and carrier side plating.

The current AP main-belt check only evaluates the target main belt. It does not model turtleback armor, inner armor layers, turrets, or complex underwater shell paths.

If you find a wrong result, please open an issue with:

- Ship name and game client language
- Shell type, gun caliber, and distance
- Target relative angle or screenshot
- Screenshot of the in-game armor view
- Result shown by the mod

## Repository Layout

```text
src\
  res_mods\
    PnFMods\
      APOvermatchAssistant\      # Loader entry, helper modules, and armor database
      ModsInstaller_4_3_1\       # UI patcher required for standalone install
    gui\
      unbound2\
        PnFMods\                 # Floating panel and settings UI
        mods\                    # Drag helper
tools\                           # Build, install, database update, and main-belt analysis tools
dist\                            # Local release artifacts, not committed
```
