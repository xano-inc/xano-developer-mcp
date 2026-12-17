import { describe, it, expect, beforeAll } from "vitest";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import {
  XANOSCRIPT_DOCS_V2,
  docsConfigFor,
  getDocsForFilePath,
  extractQuickReference,
  getXanoscriptDocsVersion,
  readXanoscriptDocsV2,
  readXanoscriptDocsStructured,
  getTopicNames,
  getAliasNames,
  resolveTopic,
  getTopicDescriptions,
  getTierFacts,
} from "./xanoscript.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DOCS_PATH = join(__dirname, "xanoscript_docs");

describe("xanoscript module", () => {
  describe("XANOSCRIPT_DOCS_V2", () => {
    it("should have all expected topics", () => {
      const expectedTopics = [
        "survival",
        "working",
        "readme",
        "essentials",
        "syntax",
        "expressions",
        "expressions/filters",
        "syntax/string-filters",
        "syntax/array-filters",
        "syntax/functions",
        "types",
        "tables",
        "functions",
        "apis",
        "tasks",
        "triggers",
        "database",
        "ai",
        "agents",
        "tools",
        "mcp-servers",
        "prompts",
        "resources",
        "unit-testing",
        "workflow-tests",
        "integrations",
        "integrations/cloud-storage",
        "integrations/search",
        "integrations/redis",
        "integrations/external-apis",
        "integrations/utilities",
        "file-uploads",
        "frontend",
        "addons",
        "debugging",
        "performance",
        "realtime",
        "realtime-v2",
        "security",
        "streaming",
        "middleware",
        "branch",
        "workspace",
        "policies",
        "policy-templates",
      ];

      expect(Object.keys(docsConfigFor({ policies: true }))).toEqual(expectedTopics);
    });

    it("should have valid DocConfig structure for each topic", () => {
      for (const [key, config] of Object.entries(XANOSCRIPT_DOCS_V2)) {
        expect(config).toHaveProperty("file");
        expect(config).toHaveProperty("applyTo");
        expect(config).toHaveProperty("description");
        expect(typeof config.file).toBe("string");
        expect(Array.isArray(config.applyTo)).toBe(true);
        expect(typeof config.description).toBe("string");
        expect(config.file).toMatch(/\.md$/);
      }
    });
  });

  describe("getDocsForFilePath", () => {
    it("should always include syntax for .xs files", () => {
      const result = getDocsForFilePath("test.xs");
      expect(result).toContain("syntax");
    });

    it("should match api files", () => {
      const result = getDocsForFilePath("api/users/create.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("apis");
      expect(result).toContain("types");
      expect(result).toContain("database");
      expect(result).toContain("unit-testing");
      // Niche topics should NOT be auto-included for apis
      expect(result).not.toContain("addons");
      expect(result).not.toContain("integrations");
      expect(result).not.toContain("schema");
      expect(result).not.toContain("streaming");
    });

    it("should match function files", () => {
      const result = getDocsForFilePath("function/format.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("functions");
      expect(result).toContain("types");
      expect(result).toContain("database");
      // Niche topics should NOT be auto-included for functions
      expect(result).not.toContain("addons");
      expect(result).not.toContain("integrations");
      expect(result).not.toContain("realtime");
      expect(result).not.toContain("schema");
      expect(result).not.toContain("streaming");
    });

    it("should match table files", () => {
      const result = getDocsForFilePath("table/users.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("tables");
    });

    it("should match task files", () => {
      const result = getDocsForFilePath("task/cleanup.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("tasks");
      expect(result).toContain("database");
      // integrations is now topic-only (not auto-included)
      expect(result).not.toContain("integrations");
    });

    it("should match trigger files", () => {
      const result = getDocsForFilePath("table/trigger/on_create.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("triggers");
    });

    it("should match ai/agent files", () => {
      const result = getDocsForFilePath("ai/agent/support_bot.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("agents");
      expect(result).toContain("types");
    });

    it("should match ai/tool files", () => {
      const result = getDocsForFilePath("ai/tool/search_docs.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("tools");
      expect(result).toContain("types");
      expect(result).toContain("database");
    });

    it("should match ai/mcp_server files", () => {
      const result = getDocsForFilePath("ai/mcp_server/my_server.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("mcp-servers");
    });

    it("should match middleware files", () => {
      const result = getDocsForFilePath("middleware/auth_check.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("middleware");
    });

    it("should match branch.xs", () => {
      const result = getDocsForFilePath("branch.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("branch");
    });

    it("should match workspace.xs", () => {
      const result = getDocsForFilePath("workspace/workspace.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("workspace");
    });

    it("should match static frontend files", () => {
      const result = getDocsForFilePath("static/index.html");
      expect(result).toContain("frontend");
    });

    it("should match run files", () => {
      const result = getDocsForFilePath("run/job/main.xs");
      expect(result).toContain("syntax");
    });

    it("should not include readme automatically", () => {
      const result = getDocsForFilePath("api/test.xs");
      expect(result).not.toContain("readme");
    });

    it("should include syntax and essentials for .xs files", () => {
      const result = getDocsForFilePath("some/random/file.xs");
      expect(result).toContain("syntax");
      expect(result).toContain("essentials");
    });
  });

  describe("extractQuickReference", () => {
    it("should extract Quick Reference section when present", () => {
      const content = `# Title

Some intro text.

## Quick Reference

Quick reference content here.

More quick reference.

## Next Section

Other content.
`;
      const result = extractQuickReference(content, "test");
      expect(result).toContain("# test");
      expect(result).toContain("## Quick Reference");
      expect(result).toContain("Quick reference content here.");
      expect(result).not.toContain("## Next Section");
      expect(result).not.toContain("Other content.");
    });

    it("should return fallback when no Quick Reference section", () => {
      const content = `# Title

Some intro text.

## First Section

Section content.

## Second Section

More content.
`;
      const result = extractQuickReference(content, "test");
      expect(result).toContain("# Title");
      expect(result).toContain("Some intro text.");
      expect(result).not.toContain("## First Section");
    });

    it("should return up to 50 lines if no sections found", () => {
      const lines = Array(100).fill("Line content").join("\n");
      const result = extractQuickReference(lines, "test");
      const resultLines = result.split("\n");
      expect(resultLines.length).toBeLessThanOrEqual(50);
    });

    it("should include Quick Reference to end if no following section", () => {
      const content = `# Title

## Quick Reference

Quick reference content.
More content.
Even more content.
`;
      const result = extractQuickReference(content, "test");
      expect(result).toContain("Quick reference content.");
      expect(result).toContain("More content.");
      expect(result).toContain("Even more content.");
    });
  });

  describe("getXanoscriptDocsVersion", () => {
    it("should return version from valid docs path", () => {
      const version = getXanoscriptDocsVersion(DOCS_PATH);
      expect(typeof version).toBe("string");
      // Version should be a semver-like string or "unknown"
      expect(version).toMatch(/^(\d+\.\d+\.\d+|unknown)$/);
    });

    it("should return unknown for invalid path", () => {
      const version = getXanoscriptDocsVersion("/nonexistent/path");
      expect(version).toBe("unknown");
    });
  });

  describe("readXanoscriptDocsV2", () => {
    it("should return the compact index when no args provided", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH);
      expect(result).toContain("# XanoScript Documentation Index");
      expect(result).toContain("Documentation version:");
    });

    it("should return the compact index when empty args provided", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, {});
      expect(result).toContain("# XanoScript Documentation Index");
    });

    it("should default to the index rather than the full README (context efficiency)", () => {
      const index = readXanoscriptDocsV2(DOCS_PATH);
      const readme = readXanoscriptDocsV2(DOCS_PATH, { topic: "readme" });
      // README must still be reachable explicitly...
      expect(readme).toContain("Workspace Structure");
      // ...but the no-arg default must be much smaller than it.
      expect(index.length).toBeLessThan(readme.length / 2);
    });

    it("should return specific topic documentation", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { topic: "syntax" });
      expect(result).toContain("Documentation version:");
    });

    it("should throw for unknown topic", () => {
      expect(() =>
        readXanoscriptDocsV2(DOCS_PATH, { topic: "nonexistent" })
      ).toThrow('Unknown topic "nonexistent"');
    });

    it("should return context-aware docs for file_path", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, {
        file_path: "api/users/create.xs",
      });
      expect(result).toContain("XanoScript Documentation for: api/users/create.xs");
      expect(result).toContain("Matched topics:");
      expect(result).toContain("Version:");
    });

    it("should support quick_reference mode for topic", () => {
      const fullResult = readXanoscriptDocsV2(DOCS_PATH, {
        topic: "syntax",
        mode: "full",
      });
      const quickResult = readXanoscriptDocsV2(DOCS_PATH, {
        topic: "syntax",
        mode: "quick_reference",
      });
      // Quick reference should be shorter
      expect(quickResult.length).toBeLessThanOrEqual(fullResult.length);
    });

    it("should support quick_reference mode for file_path", () => {
      const fullResult = readXanoscriptDocsV2(DOCS_PATH, {
        file_path: "api/test.xs",
        mode: "full",
      });
      const quickResult = readXanoscriptDocsV2(DOCS_PATH, {
        file_path: "api/test.xs",
        mode: "quick_reference",
      });
      expect(quickResult).toContain("Mode: quick_reference");
    });

    it("should default to quick_reference mode for file_path", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, {
        file_path: "api/test.xs",
      });
      expect(result).toContain("Mode: quick_reference");
    });

    it("should default to full mode for topic", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { topic: "syntax" });
      // Full mode returns the complete doc content, not quick_reference
      expect(result).not.toContain("Mode: quick_reference");
    });

    it("should support exclude_topics with file_path", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, {
        file_path: "api/users/create.xs",
        exclude_topics: ["syntax", "essentials"],
      });
      expect(result).toContain("Matched topics:");
      expect(result).not.toContain("Matched topics: syntax");
      // Verify excluded topics are not in the matched list
      const matchLine = result.split("\n").find((l: string) => l.startsWith("Matched topics:"));
      expect(matchLine).not.toContain("syntax");
      expect(matchLine).not.toContain("essentials");
    });

    it("should throw when all topics are excluded via exclude_topics", () => {
      expect(() =>
        readXanoscriptDocsV2(DOCS_PATH, {
          file_path: "branch.xs",
          exclude_topics: ["syntax", "essentials", "expressions", "debugging", "branch", "survival", "working"],
        })
      ).toThrow("No documentation found");
    });

    it("should throw for invalid docs path", () => {
      expect(() =>
        readXanoscriptDocsV2("/nonexistent/path", { topic: "syntax" })
      ).toThrow();
    });

    it("should return compact index with mode: index", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { mode: "index" });
      expect(result).toContain("# XanoScript Documentation Index");
      // Version appears once, in the canonical footer (matches every other mode).
      expect(result).toContain("Documentation version:");
      expect(result).toContain("Topics:");
      expect(result).toContain("| Topic | Description | Size | Est. Tokens |");
      // Should contain some known topics
      expect(result).toContain("| syntax |");
      expect(result).toContain("| essentials |");
      expect(result).toContain("| database |");
      // Should contain KB size indicators
      expect(result).toContain("KB |");
    });

    it("should return index mode without requiring topic or file_path", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { mode: "index" });
      // Index mode ignores topic/file_path — just returns the listing
      expect(result).toContain("# XanoScript Documentation Index");
    });

    it("mode='index' takes precedence over topic and file_path", () => {
      // Documented precedence: when mode='index' is set, the index wins and the
      // topic/file_path args are ignored (rather than returning their docs).
      const withTopic = readXanoscriptDocsV2(DOCS_PATH, {
        mode: "index",
        topic: "syntax",
      });
      const withFilePath = readXanoscriptDocsV2(DOCS_PATH, {
        mode: "index",
        file_path: "api/users/create.xs",
      });
      expect(withTopic).toContain("# XanoScript Documentation Index");
      expect(withFilePath).toContain("# XanoScript Documentation Index");
      expect(withFilePath).not.toContain("XanoScript Documentation for:");
    });

    it("omits the tier digests (survival/working) from the index table", () => {
      // Tier digests are reachable via tier=, not topic= — listing them as table
      // rows invites topic='survival' calls down a different code path.
      const index = readXanoscriptDocsV2(DOCS_PATH);
      expect(index).not.toContain("| survival |");
      expect(index).not.toContain("| working |");
      // ...but they remain discoverable in the Next steps pointers.
      expect(index).toContain("tier='survival'");
    });

    it("should return index that is significantly smaller than full docs", () => {
      const index = readXanoscriptDocsV2(DOCS_PATH, { mode: "index" });
      const full = readXanoscriptDocsV2(DOCS_PATH, { topic: "syntax", mode: "full" });
      // Index should be compact — smaller than even a single full topic
      expect(index.length).toBeLessThan(full.length);
    });
  });

  describe("getTopicNames", () => {
    it("should return all topic names", () => {
      const names = getTopicNames();
      expect(names).toEqual(Object.keys(XANOSCRIPT_DOCS_V2));
    });

    it("should return an array of strings", () => {
      const names = getTopicNames();
      expect(Array.isArray(names)).toBe(true);
      names.forEach((name) => {
        expect(typeof name).toBe("string");
      });
    });
  });

  describe("getTopicDescriptions", () => {
    it("should return formatted descriptions string", () => {
      const descriptions = getTopicDescriptions();
      expect(typeof descriptions).toBe("string");
    });

    it("should include all topics", () => {
      const descriptions = getTopicDescriptions();
      for (const key of Object.keys(XANOSCRIPT_DOCS_V2)) {
        expect(descriptions).toContain(key);
      }
    });

    it("should include topic descriptions", () => {
      const descriptions = getTopicDescriptions();
      expect(descriptions).toContain("XanoScript overview");
      expect(descriptions).toContain("Expressions, operators");
    });
  });

  describe("readXanoscriptDocsStructured", () => {
    it("should return array of TopicDoc objects", () => {
      const result = readXanoscriptDocsStructured(DOCS_PATH, {
        file_path: "api/users/create.xs",
      });
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      for (const doc of result) {
        expect(doc).toHaveProperty("topic");
        expect(doc).toHaveProperty("content");
        expect(typeof doc.topic).toBe("string");
        expect(typeof doc.content).toBe("string");
      }
    });

    it("should match the same topics as getDocsForFilePath", () => {
      const filePath = "api/users/create.xs";
      const expected = getDocsForFilePath(filePath);
      const result = readXanoscriptDocsStructured(DOCS_PATH, { file_path: filePath });
      const resultTopics = result.map((d) => d.topic);
      expect(resultTopics).toEqual(expected);
    });

    it("should respect exclude_topics", () => {
      const result = readXanoscriptDocsStructured(DOCS_PATH, {
        file_path: "api/users/create.xs",
        exclude_topics: ["syntax", "essentials"],
      });
      const topics = result.map((d) => d.topic);
      expect(topics).not.toContain("syntax");
      expect(topics).not.toContain("essentials");
    });

    it("should throw when all topics are excluded", () => {
      expect(() =>
        readXanoscriptDocsStructured(DOCS_PATH, {
          file_path: "branch.xs",
          exclude_topics: ["syntax", "essentials", "expressions", "debugging", "branch", "survival", "working"],
        })
      ).toThrow("No documentation found");
    });

    it("should use quick_reference mode by default", () => {
      const quickResult = readXanoscriptDocsStructured(DOCS_PATH, {
        file_path: "table/users.xs",
      });
      const fullResult = readXanoscriptDocsStructured(DOCS_PATH, {
        file_path: "table/users.xs",
        mode: "full",
      });
      // Quick reference content should be shorter than full
      const quickTotal = quickResult.reduce((sum, d) => sum + d.content.length, 0);
      const fullTotal = fullResult.reduce((sum, d) => sum + d.content.length, 0);
      expect(quickTotal).toBeLessThanOrEqual(fullTotal);
    });
  });

  describe("context efficiency (regression guards)", () => {
    const COMMON_PATHS = [
      "api/users/create.xs",
      "function/format.xs",
      "table/users.xs",
      "ai/agent/support_bot.xs",
      "task/cleanup.xs",
      "addon/related.xs",
    ];

    it("does not auto-bundle the tier digests (survival/working) into file_path results", () => {
      // survival/working are whole-corpus digests reachable via tier=/topic= only.
      // Auto-bundling them duplicated the granular topics and bloated every result.
      for (const fp of COMMON_PATHS) {
        const topics = getDocsForFilePath(fp);
        expect(topics, fp).not.toContain("survival");
        expect(topics, fp).not.toContain("working");
      }
    });

    it("keeps common file_path quick_reference payloads under a token ceiling", () => {
      // Guards against doc bloat or an over-broad applyTo pattern regressing context size.
      // Raised 8000 -> 8300 when the expressions topic (DEV-6594) joined the **/*.xs
      // auto-load set: its Quick Reference + Choosing + Common Mistakes extraction is a
      // deliberate ~300-token addition steering agents toward filters over expressions.
      // Raised 8300 -> 8400 for essentials Common Mistake #17 (DEV-9270): a ~90-token entry
      // steering agents away from api_key on ai.* statements and agents for one-shot calls.
      const CEILING_TOKENS = 8400;
      for (const fp of COMMON_PATHS) {
        const docs = readXanoscriptDocsStructured(DOCS_PATH, { file_path: fp });
        const bytes = docs.reduce((sum, d) => sum + d.content.length, 0);
        const estTokens = Math.ceil(bytes / 4);
        expect(estTokens, `${fp} ~${estTokens} tokens`).toBeLessThan(CEILING_TOKENS);
      }
    });

    it("ranks a file's construct doc above cross-cutting and advisory docs", () => {
      // Under a token budget, lower priority loads first and survives truncation.
      // The construct doc for the file must outrank generic supporting docs.
      const pri = (t: string) => XANOSCRIPT_DOCS_V2[t].priority ?? 99;
      expect(pri("syntax")).toBeLessThan(pri("essentials"));
      for (const construct of ["apis", "functions", "tables", "tasks", "agents", "addons"]) {
        expect(pri(construct), `${construct} vs database`).toBeLessThan(pri("database"));
        expect(pri(construct), `${construct} vs types`).toBeLessThan(pri("types"));
        expect(pri(construct), `${construct} vs security`).toBeLessThan(pri("security"));
        expect(pri(construct), `${construct} vs debugging`).toBeLessThan(pri("debugging"));
      }
    });

    it("loads topics in non-decreasing priority order when max_tokens is set", () => {
      const docs = readXanoscriptDocsStructured(DOCS_PATH, {
        file_path: "api/users/create.xs",
        max_tokens: 99999,
      });
      const priorities = docs.map((d) => XANOSCRIPT_DOCS_V2[d.topic].priority ?? 99);
      const sorted = [...priorities].sort((a, b) => a - b);
      expect(priorities).toEqual(sorted);
      expect(docs[0].topic).toBe("syntax");
    });

    it("surfaces the budget levers (max_tokens, exclude_topics) in the index output", () => {
      // The index is the first thing many agents see; the params this tool is
      // built to optimize for must be discoverable from it.
      const index = readXanoscriptDocsV2(DOCS_PATH);
      expect(index).toContain("max_tokens");
      expect(index).toContain("exclude_topics");
    });

    it("derives tier facts from the actual files (single source of truth)", () => {
      // getTierFacts is the one place size/token facts come from. Deriving from
      // real file sizes is what stops the advertised numbers drifting stale.
      const facts = getTierFacts(DOCS_PATH);
      const survivalBytes = readXanoscriptDocsV2(DOCS_PATH, { tier: "survival" }).length;
      const workingBytes = readXanoscriptDocsV2(DOCS_PATH, { tier: "working" }).length;
      // working is the larger tier, and the derived KB strings are non-empty.
      expect(workingBytes).toBeGreaterThan(survivalBytes);
      expect(facts.survival.kb).toMatch(/^\d+KB$/);
      expect(facts.working.kb).toMatch(/^\d+KB$/);
      expect(facts.survival.tokens).toMatch(/tokens$/);
      // The index Next-steps line must use the derived token figure verbatim.
      expect(readXanoscriptDocsV2(DOCS_PATH)).toContain(facts.working.tokens);
    });
  });

  describe("topic alias resolution", () => {
    it("resolves file-uploads aliases to the canonical topic", () => {
      for (const alias of ["upload", "uploads", "attachment", "storage", "multipart", "private-storage"]) {
        expect(resolveTopic(alias)).toBe("file-uploads");
      }
    });

    it("returns canonical names unchanged", () => {
      expect(resolveTopic("file-uploads")).toBe("file-uploads");
      expect(resolveTopic("database")).toBe("database");
    });

    it("returns unknown input unchanged so the Unknown-topic error can fire", () => {
      expect(resolveTopic("definitely-not-a-topic")).toBe("definitely-not-a-topic");
    });

    it("never maps an alias onto a real canonical topic name", () => {
      const canonical = new Set(getTopicNames());
      for (const alias of getAliasNames()) {
        expect(canonical.has(alias)).toBe(false);
      }
    });

    it("resolves cross-topic alias collisions deterministically (first-writer-wins)", () => {
      // These aliases are declared on two topics each; lock in the winners so a
      // future reorder of docs_index.json cannot silently flip them.
      expect(resolveTopic("http")).toBe("apis");
      expect(resolveTopic("query")).toBe("apis");
      expect(resolveTopic("hooks")).toBe("triggers");
    });

    it("serves the file-uploads doc when requested via an alias", () => {
      const viaAlias = readXanoscriptDocsV2(DOCS_PATH, { topic: "upload" });
      const viaCanonical = readXanoscriptDocsV2(DOCS_PATH, { topic: "file-uploads" });
      expect(viaAlias).toBe(viaCanonical);
      expect(viaAlias).toContain("File Uploads");
    });
  });

  describe("filter lookup (filter parameter)", () => {
    it("returns a single filter entry by display name", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { filter: "round" });
      expect(result).toContain("### `round`");
      expect(result).toContain("precision");
      expect(result).toContain("2.5432|round:1");
      // Only the requested entry, not the whole reference
      expect(result).not.toContain("### `floor`");
      expect(result.length).toBeLessThan(2000);
    });

    it("resolves canonical aliases to the same entry", () => {
      const viaAlias = readXanoscriptDocsV2(DOCS_PATH, { filter: "fsort" });
      const viaDisplay = readXanoscriptDocsV2(DOCS_PATH, { filter: "sort" });
      expect(viaAlias).toContain("### `sort` (alias `fsort`)");
      expect(viaDisplay).toContain("### `sort` (alias `fsort`)");
    });

    it("is case-insensitive", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { filter: "ROUND" });
      expect(result).toContain("### `round`");
    });

    it("returns multiple entries for comma-separated names", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, {
        filter: "to_upper, split",
      });
      expect(result).toContain("### `to_upper`");
      expect(result).toContain("### `split`");
    });

    it("returns all entries for an ambiguous name (min = array_min + num_min)", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { filter: "min" });
      expect(result).toContain("### `array_min` (alias `min`)");
      expect(result).toContain("### `min` (alias `num_min`)");
    });

    it("throws with suggestions for an unknown name", () => {
      expect(() =>
        readXanoscriptDocsV2(DOCS_PATH, { filter: "uppercase" })
      ).toThrow(/Unknown filter/);
      expect(() =>
        readXanoscriptDocsV2(DOCS_PATH, { filter: "regex" })
      ).toThrow(/Did you mean.*regex_replace/);
    });

    it("does not fall through to the index when only filter is given", () => {
      const result = readXanoscriptDocsV2(DOCS_PATH, { filter: "round" });
      expect(result).not.toContain("XanoScript Documentation Index");
    });
  });
});
