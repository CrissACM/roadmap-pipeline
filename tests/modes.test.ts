import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = join(ROOT, "skills/roadmap-pipeline");

const command = readFileSync(join(SKILL, "commands/roadmap.md"), "utf8");
const protocol = readFileSync(join(SKILL, "references/pipeline-protocol.md"), "utf8");
const router = readFileSync(join(SKILL, "SKILL.md"), "utf8");

function tableModes(): string[] {
  return [...command.matchAll(/^\| `([a-z]+)`/gm)].map((match) => match[1]!);
}

function describedModes(): string[] {
  const line = command.match(/^description: .*\(([^)]*)\)\s*$/m)?.[1];
  if (line === undefined)
    throw new Error("commands/roadmap.md has no mode list in its description");
  return line
    .split("|")
    .map((mode) => mode.trim())
    .filter(Boolean);
}

function semantics(): string {
  const line = protocol.match(/^Mode semantics: .*$/m)?.[0];
  if (line === undefined) throw new Error("pipeline-protocol.md has no `Mode semantics:` line");
  return line;
}

function headings(): string[] {
  return [...protocol.matchAll(/^### Phase (0[a-z]|[0-9]+):/gm)].map((match) => match[1]!);
}

describe("roadmap modes", () => {
  const modes = tableModes();

  it("keeps the mode table and the command description in sync", () => {
    expect(new Set(modes).size, `duplicate mode in the table: ${modes.join(", ")}`).toBe(
      modes.length,
    );
    expect(describedModes().sort()).toEqual([...modes].sort());
  });

  it("names every mode in the router and in the protocol", () => {
    for (const mode of modes) {
      expect(router, `SKILL.md never mentions \`${mode}\``).toContain(mode);
      expect(semantics(), `§2 never mentions \`${mode}\``).toContain(mode);
    }
  });

  it("points every referenced protocol phase at a real heading", () => {
    const defined = new Set(headings());
    const referenced: string[] = [];

    for (const match of protocol.matchAll(/§5 Phases? ([0-9](?:\s*[–-]\s*[0-9])?[a-z]?)/g)) {
      const [from, to] = match[1]!.split(/\s*[–-]\s*/);
      if (to === undefined) referenced.push(from!);
      else for (let phase = Number(from); phase <= Number(to); phase++) referenced.push(`${phase}`);
    }

    expect(referenced.length).toBeGreaterThan(0);
    for (const phase of referenced) {
      expect(defined.has(phase), `§2 references Phase ${phase}, which has no heading`).toBe(true);
    }
  });

  it("keeps /roadmap init greenfield-only and routed away from brownfield", () => {
    expect(command).toMatch(/\| `init`\s*\|[^|]*\|[^|]*greenfield only/);
    expect(command).toContain("route to `/roadmap audit`");
    expect(protocol).toContain("### Phase 0i");
    expect(protocol).toMatch(/Brownfield[^.]*route to `\/roadmap audit`/);
  });

  it("keeps reviewer isolation and the reviewer as sole official gate runner", () => {
    const reviewer = readFileSync(join(SKILL, "references/roles/roadmap-reviewer.md"), "utf8");
    const implementer = readFileSync(
      join(SKILL, "references/roles/roadmap-implementer.md"),
      "utf8",
    );

    expect(command).toContain("exclusively three inputs");
    expect(protocol).toContain("exclusively three inputs");
    expect(protocol).toContain("sole official gate runner");
    expect(reviewer).toContain("sole official gate runner");
    expect(reviewer).toContain("exclusively three inputs");
    expect(implementer).toContain("focused TDD tests");
    expect(implementer).toContain("Do **not** run the official profile `gates` list");
  });

  it("routes Phase 0a to the grill playbook", () => {
    expect(protocol).toContain("### Phase 0a: Deep Intent & Decision Interview (`/roadmap grill`)");
    expect(router).toContain("references/grill.md");
    expect(command).toMatch(/\| `grill`/);
  });

  it("reports worktrees from /roadmap status", () => {
    expect(command).toMatch(/\| `status`[^|]*\|[^|]*\|[^|]*git worktree list/);
    expect(protocol).toContain("`git worktree list`");
  });
});
