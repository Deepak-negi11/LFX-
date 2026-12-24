/**
 * LFX programs spell the same skill many ways ("GO", "Golang", "go"; "javascript", "JavaScript").
 * These helpers merge them under one name, so filters, counts and cards agree.
 * No server-only import: the explorer also uses this to read old `?skills=` links.
 */

/** Spellings that mean the same skill, keyed by lowercase. */
const ALIASES: Record<string, string> = {
  go: "Go",
  golang: "Go",
  "go lang": "Go",
  "go language": "Go",
  "go (golang)": "Go",
  "golang (go)": "Go",
  javascript: "JavaScript",
  js: "JavaScript",
  typescript: "TypeScript",
  ts: "TypeScript",
  rust: "Rust",
  python: "Python",
  python3: "Python",
  "python 3": "Python",
  java: "Java",
  c: "C",
  "c++": "C++",
  cpp: "C++",
  "c/c++": "C/C++",
  "c / c++": "C/C++",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  react: "React",
  reactjs: "React",
  "react.js": "React",
  "react js": "React",
  "node.js": "Node.js",
  nodejs: "Node.js",
  node: "Node.js",
  html: "HTML",
  html5: "HTML",
  css: "CSS",
  css3: "CSS",
  sql: "SQL",
  git: "Git",
  github: "GitHub",
  "github actions": "GitHub Actions",
  docker: "Docker",
  linux: "Linux",
  bash: "Bash",
  shell: "Shell",
  yaml: "YAML",
  json: "JSON",
  webassembly: "WebAssembly",
  wasm: "WebAssembly",
  pytorch: "PyTorch",
  "ci/cd": "CI/CD",
  ai: "AI",
  "ai/ml": "AI/ML",
  llm: "LLMs",
  llms: "LLMs",
  "machine learning": "Machine Learning",
  ml: "Machine Learning",
  "rest api": "REST APIs",
  "rest apis": "REST APIs",
  grpc: "gRPC",
  ebpf: "eBPF",
  prometheus: "Prometheus",
  grafana: "Grafana",
  helm: "Helm",
  terraform: "Terraform",
  markdown: "Markdown",
  documentation: "Documentation",
  "technical writing": "Technical Writing",
  solidity: "Solidity",
  blockchain: "Blockchain",
  "c language": "C",
  "c programming": "C",
  "programming in c": "C",
  "c-programming": "C",
  "python programming": "Python",
  "go programming language": "Go",
  nextjs: "Next.js",
  "next.js": "Next.js",
  container: "Containers",
  containers: "Containers",
  database: "Database",
  databases: "Database",
  "github workflow": "GitHub workflows",
  "github workflows": "GitHub workflows",
  vscode: "VS Code",
  "vs code": "VS Code",
  systemverilog: "SystemVerilog",
  "system verilog": "SystemVerilog",
  cuelang: "CUE",
  cue: "CUE",
  "risc-v isa": "RISC-V ISA",
  "riscv-isa": "RISC-V ISA",
};

/** Skills that stand for two others, so a "C" or "C++" filter also finds an org that lists "C/C++". */
const ALSO_MEANS: Record<string, string[]> = { "c/c++": ["c", "c++"] };

const key = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** The shared name for a known alias, or null when the skill has no alias. */
export function aliasFor(skill: string): string | null {
  return ALIASES[key(skill)] ?? null;
}

/** Lowercase merge key: aliases collapse to one key, anything else is compared case-insensitively. */
export function skillKey(skill: string): string {
  const a = aliasFor(skill);
  return a ? a.toLowerCase() : key(skill);
}

/** The merge key plus any keys the skill also stands for ("C/C++" -> c/c++, c, c++). */
export function skillKeysFor(skill: string): string[] {
  const k = skillKey(skill);
  return [k, ...(ALSO_MEANS[k] ?? [])];
}

/** Escapes a search phrase for use inside a RegExp. */
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Matches the phrase at the start of a word, so "rust" finds "Rust" but not "Zero-Trust",
 * and "ai" finds "AI agents" but not "Maintainers". Null for an empty phrase.
 */
export function wordStart(phrase: string): RegExp | null {
  const p = phrase.trim();
  return p ? new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(p)}`, "iu") : null;
}

/**
 * Builds a function that names each skill consistently across the whole data set:
 * the alias when there is one, otherwise the spelling used most often (ties go to the
 * spelling with capital letters, so "Kubebuilder" wins over "kubebuilder").
 */
export function skillNamer(allSkills: Iterable<string>): (skill: string) => string {
  const seen = new Map<string, Map<string, number>>();
  for (const raw of allSkills) {
    const s = raw.trim().replace(/\s+/g, " ");
    if (!s) continue;
    const k = skillKey(s);
    const variants = seen.get(k) ?? new Map<string, number>();
    variants.set(s, (variants.get(s) ?? 0) + 1);
    seen.set(k, variants);
  }
  const best = new Map<string, string>();
  for (const [k, variants] of seen) {
    const alias = ALIASES[k];
    if (alias) {
      best.set(k, alias);
      continue;
    }
    const ranked = [...variants.entries()].sort(
      (a, b) => b[1] - a[1] || Number(a[0] === a[0].toLowerCase()) - Number(b[0] === b[0].toLowerCase()) || a[0].localeCompare(b[0]),
    );
    best.set(k, ranked[0][0]);
  }
  return (skill) => best.get(skillKey(skill)) ?? skill.trim();
}
