#!/usr/bin/env node
// Compare two generated armor databases (old vs new client patch).
// Reports: ship count delta, added/removed ships, ships whose armor or main-gun
// data changed, and coverage regressions. Used to audit a patch upgrade before
// committing a regenerated armor_overmatch.json.
//
// Usage:
//   node tools/compare-armor-db.mjs <old.json> <new.json> [--verbose]

import fs from 'node:fs';

function readDb(filePath) {
  const db = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return {
    meta: db.meta || {},
    ships: db.ships || {},
  };
}

function flat(section) {
  const values = Array.isArray(section) ? section : section && Array.isArray(section.values) ? section.values : [];
  return values.filter((value) => typeof value === 'number');
}

function armorSummary(ship) {
  const armor = ship.armor || {};
  const bowStern = armor.bowStern || {};
  const belt = armor.extendedBowSternBelt || {};
  const mainBelt = armor.mainBelt || {};
  return {
    bow: flat(bowStern.bow || bowStern.fore).join(','),
    stern: flat(bowStern.stern || bowStern.aft).join(','),
    deck: flat(armor.deck).join(','),
    side: flat(armor.side).join(','),
    mainBelt: flat(mainBelt.values).join(','),
    belt: flat(belt.values).join(','),
  };
}

function gunSummary(ship) {
  const ap = ship.mainGunAp || {};
  const table = Array.isArray(ap.table) ? ap.table : [];
  return {
    caliber: ship.mainGunCaliberMm ?? null,
    he: ship.mainGunHePenMm ?? null,
    sap: ship.mainGunSapPenMm ?? null,
    apTable: table.map((row) => `${row.verticalPenetrationMm}@${row.rangeKm ?? ''}`).join('|'),
  };
}

function keyOf(ship, fallback) {
  const numeric = (ship.aliases || []).find((alias) => /^\d+$/.test(String(alias)));
  return numeric ? String(numeric) : String(fallback);
}

function diffMap(oldMap, newMap) {
  const added = [];
  const removed = [];
  const changed = [];
  for (const key of Object.keys(newMap)) {
    if (!(key in oldMap)) added.push(key);
    else if (JSON.stringify(oldMap[key]) !== JSON.stringify(newMap[key])) changed.push(key);
  }
  for (const key of Object.keys(oldMap)) {
    if (!(key in newMap)) removed.push(key);
  }
  return { added, removed, changed };
}

function coverage(ships) {
  const list = Object.values(ships);
  const withSide = list.filter((ship) => flat((ship.armor || {}).side).length > 0).length;
  const withCaliber = list.filter((ship) => Number(ship.mainGunCaliberMm) > 0).length;
  const withAp = list.filter((ship) => ship.mainGunAp && Array.isArray(ship.mainGunAp.table) && ship.mainGunAp.table.length >= 7).length;
  return {
    total: list.length,
    withSide,
    withCaliber,
    withAp,
    apCoverageRatio: withCaliber ? withAp / withCaliber : 0,
  };
}

function main() {
  const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const verbose = process.argv.includes('--verbose');
  if (args.length < 2) {
    console.error('Usage: node tools/compare-armor-db.mjs <old.json> <new.json> [--verbose]');
    process.exit(2);
  }

  const oldDb = readDb(args[0]);
  const newDb = readDb(args[1]);

  const oldShips = {};
  for (const [key, ship] of Object.entries(oldDb.ships)) oldShips[keyOf(ship, key)] = ship;
  const newShips = {};
  for (const [key, ship] of Object.entries(newDb.ships)) newShips[keyOf(ship, key)] = ship;

  const armor = {};
  const guns = {};
  for (const [key, ship] of Object.entries(oldShips)) {
    armor[key] = armorSummary(ship);
    guns[key] = gunSummary(ship);
  }
  const newArmor = {};
  const newGuns = {};
  for (const [key, ship] of Object.entries(newShips)) {
    newArmor[key] = armorSummary(ship);
    newGuns[key] = gunSummary(ship);
  }

  const armorDiff = diffMap(armor, newArmor);
  const gunDiff = diffMap(guns, newGuns);
  const oldCoverage = coverage(oldDb.ships);
  const newCoverage = coverage(newDb.ships);

  console.log('=== meta ===');
  console.log(`old build: ${oldDb.meta.gameBuild || '?'}  realm: ${oldDb.meta.realm || '?'}`);
  console.log(`new build: ${newDb.meta.gameBuild || '?'}  realm: ${newDb.meta.realm || '?'}`);
  if (oldDb.meta.gameBuild && oldDb.meta.gameBuild === newDb.meta.gameBuild) {
    console.log('!! WARNING: both databases report the same gameBuild; regeneration may not have run.');
  }

  console.log('\n=== coverage ===');
  console.log(`ships:        ${oldCoverage.total} -> ${newCoverage.total}  (${newCoverage.total - oldCoverage.total >= 0 ? '+' : ''}${newCoverage.total - oldCoverage.total})`);
  console.log(`with side:    ${oldCoverage.withSide} -> ${newCoverage.withSide}`);
  console.log(`with caliber: ${oldCoverage.withCaliber} -> ${newCoverage.withCaliber}`);
  console.log(`with AP tbl:  ${oldCoverage.withAp} -> ${newCoverage.withAp}`);
  console.log(`AP ratio:     ${(oldCoverage.apCoverageRatio * 100).toFixed(1)}% -> ${(newCoverage.apCoverageRatio * 100).toFixed(1)}%  (must stay >= 40%)`);
  if (newCoverage.apCoverageRatio < 0.4) {
    console.log('!! REGRESSION: AP coverage below the 40% gate enforced by tools/test.ps1');
  }

  console.log('\n=== ships added (new hulls in this client) ===');
  if (!armorDiff.added.length) console.log('(none)');
  for (const key of armorDiff.added) {
    const ship = newShips[key];
    console.log(`+ ${key}  name=${ship.name}  caliber=${ship.mainGunCaliberMm ?? '-'}  apTable=${(ship.mainGunAp && ship.mainGunAp.table || []).length}`);
  }

  console.log('\n=== ships removed ===');
  if (!armorDiff.removed.length) console.log('(none)');
  for (const key of armorDiff.removed) console.log(`- ${key}  name=${oldShips[key] && oldShips[key].name}`);

  console.log('\n=== armor changed ===');
  console.log(`count: ${armorDiff.changed.length}`);
  const show = verbose ? armorDiff.changed : armorDiff.changed.slice(0, 15);
  for (const key of show) {
    const before = armor[key];
    const after = newArmor[key];
    const fields = Object.keys(before).filter((field) => before[field] !== after[field]);
    console.log(`~ ${key} (${newShips[key] && newShips[key].name})  [${fields.join(', ')}]`);
    if (verbose) {
      for (const field of fields) {
        console.log(`    ${field}: ${before[field] || '(empty)'} -> ${after[field] || '(empty)'}`);
      }
    }
  }
  if (!verbose && armorDiff.changed.length > show.length) {
    console.log(`... ${armorDiff.changed.length - show.length} more (rerun with --verbose)`);
  }

  console.log('\n=== main-gun changed ===');
  console.log(`count: ${gunDiff.changed.length}`);
  const showGuns = verbose ? gunDiff.changed : gunDiff.changed.slice(0, 10);
  for (const key of showGuns) {
    console.log(`~ ${key} (${newShips[key] && newShips[key].name})`);
    if (verbose) {
      console.log(`    caliber: ${guns[key].caliber} -> ${newGuns[key].caliber}`);
      console.log(`    HE:      ${guns[key].he} -> ${newGuns[key].he}`);
      console.log(`    SAP:     ${guns[key].sap} -> ${newGuns[key].sap}`);
      if (guns[key].apTable !== newGuns[key].apTable) console.log('    AP table changed');
    }
  }
  if (!verbose && gunDiff.changed.length > showGuns.length) {
    console.log(`... ${gunDiff.changed.length - showGuns.length} more (rerun with --verbose)`);
  }

  // Exit non-zero on the two conditions that should block a commit.
  if (armorDiff.removed.length || newCoverage.apCoverageRatio < 0.4) {
    console.log('\nRESULT: review required (removed ships or AP coverage regression).');
    process.exit(1);
  }
  console.log('\nRESULT: ok');
}

main();
