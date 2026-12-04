// Three fictional fixture families for checking the allocation engine.
// In production these become row-by-row comparisons against the PLECS Excel workbook.
import type { AllocationConfig, AreaId, GoalTemplate, Rating } from "@/data/types";
import { allocateArea, type AllocationResult } from "@/lib/engine";

export interface FixtureCase {
  label: string;
  area: AreaId;
  level: 1 | 2 | 3;
  ratings: Record<string, Rating>;
  activeIds?: string[];
  /** expected chosen template ids (in order) with gatewayMode "first", maxActivePerArea 2 */
  expected: string[];
  /** expected with gatewayMode "sequence-zero" */
  expectedSeqZero: string[];
}

export interface FixtureFamily {
  id: string;
  name: string;
  description: string;
  cases: FixtureCase[];
}

export const FIXTURE_FAMILIES: FixtureFamily[] = [
  {
    id: "fx-a",
    name: "Family A — gateways rated low",
    description: "Both Sleep gateway goals need work, so they come before everything else. Nutrition gateways are already established and are skipped.",
    cases: [
      {
        label: "Sleep · Level 1",
        area: "sleep", level: 1,
        ratings: { "SL1-01": 1, "SL1-02": 2, "SL1-03": 1, "SL1-04": 1, "SL1-05": 3, "SL1-06": 2 },
        expected: ["SL1-01", "SL1-02"],
        expectedSeqZero: ["SL1-01", "SL1-03"],
      },
      {
        label: "Nutrition · Level 1",
        area: "nutrition", level: 1,
        ratings: { "NU1-01": 3, "NU1-02": 4, "NU1-03": 2, "NU1-04": 1, "NU1-05": 2, "NU1-06": 1, "NU1-07": 2 },
        expected: ["NU1-04", "NU1-06"],
        expectedSeqZero: ["NU1-04", "NU1-06"],
      },
    ],
  },
  {
    id: "fx-b",
    name: "Family B — ties broken by sequence",
    description: "Every Social & Emotional goal is rated 2, so sequence order decides. In Parent Connection a gateway rated 2 still beats non-gateway goals rated 1.",
    cases: [
      {
        label: "Social & Emotional · Level 1",
        area: "social", level: 1,
        ratings: { "SE1-01": 4, "SE1-02": 3, "SE1-03": 2, "SE1-04": 2, "SE1-05": 2, "SE1-06": 3, "SE1-07": 2, "SE1-08": 2 },
        expected: ["SE1-03", "SE1-04"],
        expectedSeqZero: ["SE1-03", "SE1-04"],
      },
      {
        label: "Parent Connection · Level 1",
        area: "parent", level: 1,
        ratings: { "PC1-01": 3, "PC1-02": 2, "PC1-03": 1, "PC1-04": 1 },
        expected: ["PC1-02", "PC1-03"],
        expectedSeqZero: ["PC1-03", "PC1-04"],
      },
    ],
  },
  {
    id: "fx-c",
    name: "Family C — established goals & a full slot",
    description: "Sleep is already going well (nothing selected). Motor has one gateway established. Nutrition already has one active goal, so only one slot is free.",
    cases: [
      {
        label: "Motor & Movement · Level 1",
        area: "motor", level: 1,
        ratings: { "MM1-01": 2, "MM1-02": 4, "MM1-03": 1, "MM1-04": 3, "MM1-05": 1, "MM1-06": 2 },
        expected: ["MM1-01", "MM1-03"],
        expectedSeqZero: ["MM1-03", "MM1-05"],
      },
      {
        label: "Sleep · Level 1",
        area: "sleep", level: 1,
        ratings: { "SL1-01": 3, "SL1-02": 4, "SL1-03": 3, "SL1-04": 4, "SL1-05": 3, "SL1-06": 3 },
        expected: [],
        expectedSeqZero: [],
      },
      {
        label: "Nutrition · Level 1 (one goal already active)",
        area: "nutrition", level: 1,
        ratings: { "NU1-01": 1, "NU1-02": 3, "NU1-03": 1, "NU1-05": 2, "NU1-06": 2, "NU1-07": 1 },
        activeIds: ["NU1-04"],
        expected: ["NU1-01"],
        expectedSeqZero: ["NU1-01"],
      },
    ],
  },
];

export function runFixtureCase(c: FixtureCase, bank: GoalTemplate[], cfg: AllocationConfig): AllocationResult {
  const pool = bank.filter((t) => t.area === c.area && t.level === c.level);
  const active = c.activeIds ?? [];
  return allocateArea(pool, c.ratings, new Set(active), cfg.maxActivePerArea - active.length, cfg);
}

export function expectedFor(c: FixtureCase, cfg: AllocationConfig): string[] | null {
  if (cfg.maxActivePerArea !== 2) return null;
  return cfg.gatewayMode === "first" ? c.expected : c.expectedSeqZero;
}
