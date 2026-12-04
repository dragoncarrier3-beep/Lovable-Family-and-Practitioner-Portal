// Allocation engine check: runs the three fixture families under both gateway modes.
// Usage: npm run test:alloc
import { buildGoalBank } from "../src/data/goalBank";
import { DEFAULT_CONFIG } from "../src/data/seed";
import { FIXTURE_FAMILIES, runFixtureCase } from "../src/pages/admin/allocationFixtures";

const bank = buildGoalBank();
let failures = 0;
const rows: Record<string, string>[] = [];

for (const mode of ["first", "sequence-zero"] as const) {
  const cfg = { ...DEFAULT_CONFIG, gatewayMode: mode };
  for (const fam of FIXTURE_FAMILIES) {
    for (const c of fam.cases) {
      const res = runFixtureCase(c, bank, cfg);
      const actual = res.chosen.map((s) => s.template.id);
      const expected = mode === "first" ? c.expected : c.expectedSeqZero;
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      if (!pass) failures++;
      rows.push({
        mode,
        family: fam.name.split(" — ")[0],
        case: c.label,
        expected: expected.join(", ") || "(none)",
        actual: actual.join(", ") || "(none)",
        result: pass ? "PASS" : "FAIL",
      });
    }
  }
}

console.table(rows);
console.log(failures ? `\n✗ ${failures} case(s) failed` : `\n✓ All ${rows.length} allocation cases passed`);
if (failures) process.exit(1);
