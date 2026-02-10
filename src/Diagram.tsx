import { useState } from "react";

const views = ["architecture", "loop", "sessions", "packages", "ccbot", "timeline"];

const orchSteps = [
  { id: 1, label: "Crash Recovery", icon: "🔄", desc: "On startup, detect orphaned Claude Code processes via process registry. Restore workflow state from event log. Fire overdue timers immediately.", color: "#ef4444" },
  { id: 2, label: "Process Inbox", icon: "📥", desc: "Read new feature requests. Create workflow (type: feature), decompose into task DAG with dependencies via DAG Builder.", color: "#8b5cf6" },
  { id: 3, label: "Process Commands", icon: "💬", desc: "Read bot commands from event store (fix, retry, deploy, merge, stop, status, freeform). Classify intent via Claude API.", color: "#a78bfa" },
  { id: 4, label: "Decompose Features", icon: "🧠", desc: "DAG Builder breaks features into task graphs with repo dependencies. Identifies parallel execution paths. Creates activities: decompose_feature.", color: "#6366f1" },
  { id: 5, label: "Resolve DAG + Spawn", icon: "⚡", desc: "DAG Resolver finds ready tasks (dependencies satisfied, concurrency available). Session Spawner launches Claude Code via Bun.spawn() with role templates + knowledge injection.", color: "#3b82f6" },
  { id: 6, label: "Monitor Sessions", icon: "👁", desc: "Track session heartbeats via process registry. Detect stale sessions (>10min). Apply retry with exponential backoff. Max 3 attempts before escalation.", color: "#0ea5e9" },
  { id: 7, label: "Check Conflicts", icon: "🔀", desc: "Detect merge conflicts across active PRs. Auto-rebase with git rebase + force-with-lease (max 3 attempts). Escalate unresolvable conflicts.", color: "#f59e0b" },
  { id: 8, label: "QA + Design Verify", icon: "🧪", desc: "Spawn QA sessions for test generation + BrowserStack MCP. Trigger Figma MCP design verification via Cowork. Classify failures (flaky vs real).", color: "#10b981" },
  { id: 9, label: "Fix Loop", icon: "🔁", desc: "Route failures back to implementation sessions. Activity status: failed -> retrying -> scheduled. Exponential backoff with configurable maxAttempts.", color: "#f97316" },
  { id: 10, label: "Merge Gate", icon: "✅", desc: "All CI checks green + approving review + no conflicts + not draft + not in requireApproval list. gh pr merge --squash. Human gate for terraform/security.", color: "#22c55e" },
  { id: 11, label: "Notify + Complete", icon: "📢", desc: "Post results to CC Messenger thread. Record workflow completion event. Unblock downstream workflows. Update Shortcut stories.", color: "#a78bfa" },
];

const sessions = [
  { id: "orch", name: "orchestrator", runtime: "Bun + Workflow Engine", type: "loop", repo: "conductor/", desc: "Event-sourced workflow engine: DAG resolution, session spawning, crash recovery, timer scheduling", color: "#6366f1", icon: "🎯",
    cmd: "bun cli start [--with-bot]",
    skills: ["conductor-setup", "conductor-config", "conductor-services", "conductor-status"] },
  { id: "mobile", name: "frontend-mobile-{feature}", runtime: "Claude Code", type: "parallel", repo: "mobile-monorepo", desc: "React Native + Android + iOS implementation with knowledge injection", color: "#3b82f6", icon: "📱",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["mobile-rn", "mobile-android", "mobile-ios", "pr-lifecycle"] },
  { id: "ext", name: "frontend-ext-{feature}", runtime: "Claude Code", type: "parallel", repo: "extension-wallet", desc: "Browser extension (Manifest V3) implementation", color: "#0ea5e9", icon: "🧩",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["extension-chrome", "pr-lifecycle"] },
  { id: "back", name: "backend-{feature}", runtime: "Claude Code", type: "parallel", repo: "backend-*", desc: "FastAPI / Python backend services", color: "#14b8a6", icon: "⚙️",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["backend-fastapi", "pr-lifecycle"] },
  { id: "infra", name: "infra-{feature}", runtime: "Claude Code", type: "sequential", repo: "platform-gitops + terraform", desc: "GitOps, Terraform, Helm configs (ALWAYS requires human approval)", color: "#f59e0b", icon: "☁️",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["infra-gitops", "infra-terraform", "pr-lifecycle"] },
  { id: "qa", name: "qa-{feature}", runtime: "Claude Code", type: "dependent", repo: "target repo", desc: "Test generation + BrowserStack MCP + failure classification (flaky vs real)", color: "#10b981", icon: "🧪",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["qa-browserstack", "qa-detox"] },
  { id: "cicd", name: "cicd-monitor", runtime: "Claude Code", type: "loop", repo: "conductor/", desc: "Poll PR checks, auto-rebase conflicts, gate merges, re-run transient CI failures", color: "#f97316", icon: "🔄",
    cmd: "Bun.spawn('claude', ['--session', 'cicd-monitor', '-p', template])",
    skills: ["cicd-github-actions", "pr-lifecycle"] },
  { id: "fix", name: "fix-{issue}", runtime: "Claude Code", type: "triggered", repo: "target repo", desc: "Targeted bug fix: read PR, read CI logs, diagnose, fix, push", color: "#ef4444", icon: "🔧",
    cmd: "Bun.spawn('claude', ['--session', sessionName, '--cwd', repoPath, '-p', template])",
    skills: ["pr-lifecycle"] },
  { id: "pm", name: "pm-agent", runtime: "Cowork", type: "triggered", repo: "n/a", desc: "Shortcut MCP: create epics + stories, track progress", color: "#8b5cf6", icon: "📋",
    cmd: "Cowork task: Create Shortcut stories via MCP from DAG tasks",
    skills: ["shortcut-pm"] },
  { id: "design", name: "design-verifier", runtime: "Cowork", type: "triggered", repo: "n/a", desc: "Figma MCP: spec comparison, deviation reports", color: "#ec4899", icon: "🎨",
    cmd: "Cowork task: Fetch Figma specs then compare with PR screenshots",
    skills: ["figma-verify"] },
  { id: "bot", name: "bot-listener", runtime: "Hono HTTP", type: "loop", repo: "conductor/", desc: "CC Messenger webhook API (port 3100). Intent classification via Claude API. Bidirectional thread replies.", color: "#a78bfa", icon: "💬",
    cmd: "bun cli start --with-bot",
    skills: ["cc-messenger"] },
];

const packages = [
  { name: "@conductor/core", path: "packages/core", desc: "Types (Zod v4), event store, workflow engine, DAG builder/resolver, session spawner/monitor, conflict checker, knowledge selector", color: "#6366f1", icon: "🧱",
    modules: ["types/ (Zod schemas)", "store/ (event-store, projections, crash-recovery, audit)", "workflow/ (engine, scheduler)", "dag/ (builder, resolver)", "session/ (spawner, monitor)", "knowledge/ (selector)"] },
  { name: "@conductor/orchestrator", path: "packages/orchestrator", desc: "Workflow engine entry point with crash recovery and timer-based scheduling. Runs the base tick loop.", color: "#3b82f6", icon: "🎯",
    modules: ["index.ts (entry point)", "Base tick: inbox → commands → decompose → spawn → monitor → merge"] },
  { name: "@conductor/cli", path: "packages/cli", desc: "CLI commands for managing Conductor: init, start, stop, status, spawn, request, report, history", color: "#10b981", icon: "⌨️",
    modules: ["init", "start [--with-bot]", "stop", "status", "spawn <role> <repo>", "request <name>", "report --session <name> --status <status>", "history <featureId>"] },
  { name: "@conductor/bot-listener", path: "packages/bot-listener", desc: "Hono HTTP API for CC Messenger webhooks. Intent classification via Claude API. Thread-aware replies.", color: "#a78bfa", icon: "💬",
    modules: ["server.ts (Hono, port 3100)", "classifier.ts (Claude API intent classification)", "messenger.ts (thread replies, notifications)", "POST /api/webhook", "POST /api/request", "POST /api/command", "GET /api/status[/:featureId]"] },
  { name: "@conductor/runner", path: "packages/runner", desc: "Bootstrap, orchestrate, and cleanup for CI environments (GitHub Actions, GitLab CI). Remote config support.", color: "#f59e0b", icon: "🏃",
    modules: ["entrypoint.ts", "--mode=full | bootstrap | cleanup", "Auto-detect: GitHub Actions / GitLab CI / local", "Remote config: URL or git repo"] },
  { name: "@conductor/frontend", path: "packages/frontend", desc: "Web dashboard for monitoring workflows, sessions, DAGs, and event history. Real-time status and controls.", color: "#ec4899", icon: "🖥",
    modules: ["React + Vite", "Workflow dashboard", "Session monitor", "DAG visualizer", "Event timeline", "Bot command interface"] },
];

const timeline = [
  { week: "1-2", phase: "A", title: "Orchestrator Core", color: "#6366f1", items: [
    "Set up conductor monorepo + Bun workspace",
    "Implement event store with SQLite (WAL mode)",
    "Build DAG builder and resolver",
    "Create role templates (orchestrator, backend, frontend-mobile, frontend-ext)",
    "Scaffold knowledge base (organization/, context/, repositories/)",
    "Milestone: single session to single PR"
  ]},
  { week: "3-4", phase: "B", title: "Parallel Sessions + CC Bot", color: "#3b82f6", items: [
    "Session spawner with Bun.spawn() + process registry",
    "DAG dependency resolution with concurrency limits",
    "Shortcut MCP integration via Cowork",
    "Bot listener: Hono HTTP API + intent classification via Claude API",
    "CC Messenger bidirectional webhooks",
    "Complete knowledge bases per repo",
    "Milestone: parallel across repos, bot handles fix/status"
  ]},
  { week: "5-6", phase: "C", title: "Review and Verify Loop", color: "#ec4899", items: [
    "Copilot review polling (gh pr checks)",
    "Auto-address review comments then push",
    "Figma MCP design verification via Cowork",
    "Design deviation then fix then re-verify cycle",
    "Add frameworks/tooling knowledge"
  ]},
  { week: "7-8", phase: "D", title: "Testing and CI Loop", color: "#10b981", items: [
    "BrowserStack MCP integration",
    "QA agent test generation templates",
    "Failure classification (flaky vs real vs build vs lint)",
    "Failure then fix then re-test iteration",
    "Add patterns knowledge"
  ]},
  { week: "9-10", phase: "E", title: "Merge and Deploy", color: "#f97316", items: [
    "CI/CD monitor: auto-rebase, merge gating, transient failure retry",
    "Infra Agent for GitOps + Helm updates",
    "Human approval gates (terraform, security, 500+ line PRs)",
    "CC Bot deploy/merge/stop commands",
    "End-to-end: request to deploy to notify"
  ]},
  { week: "11-12", phase: "F", title: "Hardening", color: "#22c55e", items: [
    "Crash recovery: orphaned process detection, timer recovery",
    "Cost tracking (duration, tokens, session count)",
    "CI Runner package for GitHub Actions / GitLab CI",
    "Rate limiting for MCP calls",
    "Stress test with 3+ simultaneous features",
    "Automated knowledge freshness checks"
  ]},
];

const ccCommands = [
  { cmd: "Implement [feature]", icon: "🚀", desc: "Full pipeline: decompose into DAG, create Shortcut stories, spawn parallel sessions, test, merge, deploy", example: "Implement dark mode for swap screen", color: "#6366f1" },
  { cmd: "Fix [issue] on [PR/repo]", icon: "🔧", desc: "Spawns targeted fix session: read PR, read CI logs, diagnose, fix, push. Workflow type: fix", example: "Fix the crash on PR #891 in mobile-monorepo", color: "#ef4444" },
  { cmd: "Status", icon: "📊", desc: "Returns summary from event store: active workflows, sessions, PRs, test results, blockers", example: "What is the status of the swap feature?", color: "#0ea5e9" },
  { cmd: "Retry tests on [PR]", icon: "🔁", desc: "Re-triggers QA agent for the specified PR with BrowserStack MCP", example: "Retry browserstack tests on extension PR #67", color: "#f97316" },
  { cmd: "Deploy [service] to [env]", icon: "📦", desc: "Triggers Infra Agent to update platform-gitops. Human gate for production.", example: "Deploy backend-swap to staging", color: "#22c55e" },
  { cmd: "Merge [PR]", icon: "🔀", desc: "Force-triggers merge check. Still respects all gates (CI green, review approved, no conflicts)", example: "Merge PR #891 if checks pass", color: "#a78bfa" },
  { cmd: "Stop [feature/session]", icon: "⏹", desc: "Gracefully terminates all active sessions for a feature. Records cancellation events.", example: "Stop the swap feature work", color: "#64748b" },
  { cmd: "Freeform message", icon: "💭", desc: "Claude API classifies intent and routes to the best command type automatically", example: "The auth flow looks broken on Android, can you look?", color: "#ec4899" },
];

const ccThread = [
  { sender: "human", name: "Stan", msg: "Fix the failing test on PR #891" },
  { sender: "bot", msg: "Classified as fix_request. Spawning fix session for PR #891..." },
  { sender: "bot", msg: "Found it. Swap validation test expected 0.01 but got 0.001. Decimal precision issue. Fixing..." },
  { sender: "bot", msg: "Pushed fix to feature/token-swap. CI re-running. Session reported: pr_created." },
  { sender: "human", name: "Stan", msg: "Also add a test for the edge case with 0 amount" },
  { sender: "bot", msg: "Spawning new fix session for edge case test..." },
  { sender: "bot", msg: "Added test_swap_zero_amount. All 48 tests passing. Session status: merged." },
  { sender: "human", name: "Stan", msg: "Great, merge it" },
  { sender: "bot", msg: "Merge gates passed (CI green, review approved, no conflicts). Merged PR #891 via gh pr merge --squash." },
];

var flowSteps = ["CC Messenger", "POST /api/webhook", "Intent Classifier", "Event Store", "Workflow Engine", "Bun.spawn(claude)", "conductor report", "Thread Reply"];

function CCBotView() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ background: "#1e293b", borderRadius: 12, padding: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 4 }}>CC Messenger Bot - Hono HTTP API (port 3100)</div>
        <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 10 }}>DM or @mention the bot. Claude API classifies intent, routes to workflow engine via event store, replies in same thread.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {ccCommands.map(function(c, i) {
            return (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 10px", background: "#0f172a", borderRadius: 8, borderLeft: "2px solid " + c.color }}>
                <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>{c.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{c.cmd}</div>
                  <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 1 }}>{c.desc}</div>
                  <div style={{ fontSize: 10, color: c.color, marginTop: 2, fontStyle: "italic" }}>{c.example}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ background: "#1e293b", borderRadius: 12, padding: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 4 }}>API Endpoints</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {[
            { method: "POST", path: "/api/webhook", desc: "Messenger webhook (classify and route)", color: "#a78bfa" },
            { method: "POST", path: "/api/request", desc: "Submit feature request", color: "#6366f1" },
            { method: "POST", path: "/api/command", desc: "Send direct command", color: "#3b82f6" },
            { method: "GET", path: "/api/status[/:featureId]", desc: "Session summary / feature progress", color: "#0ea5e9" },
            { method: "GET", path: "/health", desc: "Health check", color: "#10b981" },
          ].map(function(e, i) {
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 10px", background: "#0f172a", borderRadius: 6 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: e.color, background: e.color + "20", padding: "1px 6px", borderRadius: 4, fontFamily: "monospace" }}>{e.method}</span>
                <code style={{ fontSize: 11, color: "#e2e8f0" }}>{e.path}</code>
                <span style={{ fontSize: 10, color: "#64748b", marginLeft: "auto" }}>{e.desc}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ background: "#1e293b", borderRadius: 12, padding: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 8 }}>Example Conversation Thread</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {ccThread.map(function(m, i) {
            var isHuman = m.sender === "human";
            return (
              <div key={i} style={{ display: "flex", justifyContent: isHuman ? "flex-end" : "flex-start" }}>
                <div style={{
                  maxWidth: "75%", padding: "6px 10px", borderRadius: 8,
                  background: isHuman ? "#3b82f6" : "#334155",
                  color: "#fff", fontSize: 11
                }}>
                  {isHuman && <div style={{ fontSize: 9, color: "#93c5fd", marginBottom: 2 }}>{m.name}</div>}
                  {!isHuman && <div style={{ fontSize: 9, color: "#a78bfa", marginBottom: 2 }}>Conductor Bot</div>}
                  {m.msg}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 10, padding: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>FLOW: Message to Event to Session to Reply</div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
          {flowSteps.map(function(s, i) {
            return (
              <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 9, color: "#e2e8f0", background: "#1e293b", padding: "3px 6px", borderRadius: 4 }}>{s}</span>
                {i < flowSteps.length - 1 && <span style={{ fontSize: 9, color: "#6366f1" }}>-&gt;</span>}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PackagesView({ sel, setSel }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 4, justifyContent: "center", flexWrap: "wrap" }}>
        {[
          { label: "Bun >= 1.1", color: "#f5a623" },
          { label: "TypeScript (strict)", color: "#3178c6" },
          { label: "Zod v4", color: "#3068b7" },
          { label: "Hono", color: "#e36002" },
          { label: "SQLite (WAL)", color: "#003b57" },
          { label: "Biome", color: "#60a5fa" },
        ].map(function(t) {
          return (
            <span key={t.label} style={{ fontSize: 10, color: t.color, background: t.color + "15", padding: "2px 8px", borderRadius: 4, border: "1px solid " + t.color + "30" }}>
              {t.label}
            </span>
          );
        })}
      </div>
      {packages.map(function(p) {
        return (
          <div key={p.name} onClick={function() { setSel(sel === p.name ? null : p.name); }}
            style={{
              background: sel === p.name ? p.color + "15" : "#1e293b",
              border: "1px solid " + (sel === p.name ? p.color : "#334155"),
              borderRadius: 10, padding: "10px 14px", cursor: "pointer"
            }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>{p.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "#fff" }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>{p.desc}</div>
                </div>
              </div>
            </div>
            {sel === p.name && (
              <div style={{ marginTop: 8, padding: 8, background: "#0f172a", borderRadius: 6 }}>
                <div style={{ fontSize: 10, color: "#64748b", marginBottom: 4 }}>PATH: <span style={{ color: p.color }}>{p.path}</span></div>
                <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3 }}>MODULES / COMMANDS</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {p.modules.map(function(m) {
                    return (
                      <code key={m} style={{ fontSize: 10, color: "#a5b4fc", padding: "2px 6px", background: "#6366f110", borderRadius: 3 }}>{m}</code>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ padding: 12, background: "#6366f110", border: "1px solid #6366f130", borderRadius: 10 }}>
        <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 700, marginBottom: 4 }}>EVENT-SOURCED ARCHITECTURE</div>
        <div style={{ fontSize: 12, color: "#94a3b8" }}>
          All state changes recorded as immutable events in SQLite (<span style={{ color: "#fff", fontWeight: 600 }}>conductor.db</span>).
          Current state reconstructed via projections. Snapshots every 100 events for faster replay.
          Process registry tracks spawned PIDs with heartbeats. Persisted timers survive crashes.
        </div>
      </div>
    </div>
  );
}

export default function Diagram() {
  const [view, setView] = useState("architecture");
  const [sel, setSel] = useState(null);
  const [loopStep, setLoopStep] = useState(null);

  return (
    <div style={{ background: "#0f172a", minHeight: "100vh", color: "#e2e8f0", fontFamily: "system-ui, -apple-system, sans-serif", padding: "16px 20px" }}>
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, textAlign: "center", margin: "0 0 2px", color: "#fff" }}>
          🎯 Conductor
        </h1>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: 12, margin: "0 0 14px" }}>
          Multi-Agent Orchestration Framework — Bun + Claude Code + Event Sourcing + Agent Skills
        </p>

        <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 14, flexWrap: "wrap" }}>
          {views.map(function(v) {
            var labels = { architecture: "🏗 Architecture", loop: "🔄 Workflow Engine", sessions: "💻 Sessions", packages: "📦 Packages", ccbot: "💬 Bot API", timeline: "📅 Timeline" };
            return (
              <button key={v} onClick={function() { setView(v); setSel(null); setLoopStep(null); }}
                style={{
                  padding: "5px 14px", borderRadius: 8, border: "1px solid",
                  borderColor: view === v ? "#6366f1" : "#334155",
                  background: view === v ? "#6366f1" : "transparent",
                  color: view === v ? "#fff" : "#94a3b8", fontSize: 11, fontWeight: 600, cursor: "pointer"
                }}>
                {labels[v]}
              </button>
            );
          })}
        </div>

        {view === "architecture" && (
          <div>
            <svg viewBox="0 0 880 620" style={{ width: "100%", borderRadius: 12, background: "#0f172a" }}>
              <rect x={240} y={12} width={400} height={78} rx={12} fill="#1e293b" stroke="#6366f1" strokeWidth={2} />
              <text x={440} y={34} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700}>🎯 Conductor Workflow Engine</text>
              <text x={440} y={50} textAnchor="middle" fill="#94a3b8" fontSize={10}>Event-sourced orchestrator — DAG resolution — Session spawning</text>
              <text x={440} y={64} textAnchor="middle" fill="#6366f1" fontSize={9}>Bun + TypeScript + Zod v4 + SQLite (WAL)</text>
              <text x={440} y={78} textAnchor="middle" fill="#a78bfa" fontSize={8}>bun cli start [--with-bot]</text>

              <rect x={310} y={108} width={260} height={36} rx={8} fill="#1e293b" stroke="#f59e0b" strokeWidth={1} strokeDasharray="4,3" />
              <text x={440} y={124} textAnchor="middle" fill="#f59e0b" fontSize={10}>🗄 conductor.db (SQLite event store)</text>
              <text x={440} y={138} textAnchor="middle" fill="#f59e0b" fontSize={8}>events | snapshots | process_registry | timers</text>
              <line x1={440} y1={90} x2={440} y2={108} stroke="#f59e0b" strokeWidth={1} strokeDasharray="3,3" />

              <rect x={20} y={163} width={520} height={22} rx={4} fill="#3b82f615" />
              <text x={30} y={178} fill="#3b82f6" fontSize={10} fontWeight={700}>CLAUDE CODE SESSIONS (Bun.spawn — parallel per DAG task)</text>

              {[
                { x: 30, label: "📱 frontend-mobile", sub: "mobile-monorepo", color: "#3b82f6" },
                { x: 165, label: "🧩 frontend-ext", sub: "extension-wallet", color: "#0ea5e9" },
                { x: 300, label: "⚙️ backend", sub: "backend-*", color: "#14b8a6" },
                { x: 435, label: "☁️ infra", sub: "gitops + terraform", color: "#f59e0b" },
              ].map(function(s, i) {
                return (
                  <g key={i}>
                    <rect x={s.x} y={194} width={125} height={58} rx={10} fill="#1e293b" stroke={s.color} strokeWidth={1.5} />
                    <text x={s.x + 62} y={216} textAnchor="middle" fill="#fff" fontSize={10} fontWeight={600}>{s.label}</text>
                    <text x={s.x + 62} y={232} textAnchor="middle" fill="#64748b" fontSize={9}>{s.sub}</text>
                    <text x={s.x + 62} y={246} textAnchor="middle" fill={s.color} fontSize={7}>template + knowledge</text>
                    <line x1={s.x + 62} y1={194} x2={440} y2={144} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              {[
                { x: 30, label: "🐙 gh CLI", sub: "PR / merge / rebase", color: "#6b7280" },
                { x: 165, label: "🤖 Copilot", sub: "Review comments", color: "#1a7f37" },
                { x: 300, label: "▶️ GH Actions", sub: "CI/CD builds", color: "#2088ff" },
                { x: 435, label: "🧪 BrowserStack", sub: "MCP tests", color: "#f97316" },
              ].map(function(t, i) {
                return (
                  <g key={i}>
                    <rect x={t.x} y={270} width={125} height={40} rx={8} fill={t.color + "15"} stroke={t.color + "40"} strokeWidth={1} />
                    <text x={t.x + 62} y={286} textAnchor="middle" fill="#e2e8f0" fontSize={10} fontWeight={600}>{t.label}</text>
                    <text x={t.x + 62} y={300} textAnchor="middle" fill="#64748b" fontSize={9}>{t.sub}</text>
                  </g>
                );
              })}

              <rect x={600} y={163} width={260} height={22} rx={4} fill="#a78bfa15" />
              <text x={610} y={178} fill="#a78bfa" fontSize={10} fontWeight={700}>COWORK + BOT (triggered by engine)</text>

              {[
                { y: 194, label: "📋 PM Agent", sub: "Shortcut MCP", color: "#8b5cf6" },
                { y: 254, label: "🎨 Design Verifier", sub: "Figma MCP", color: "#ec4899" },
                { y: 314, label: "💬 Bot Listener (Hono)", sub: "CC Messenger API :3100", color: "#a78bfa" },
              ].map(function(c, i) {
                return (
                  <g key={i}>
                    <rect x={610} y={c.y} width={240} height={46} rx={10} fill="#1e293b" stroke={c.color} strokeWidth={1.5} />
                    <text x={730} y={c.y + 20} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{c.label}</text>
                    <text x={730} y={c.y + 36} textAnchor="middle" fill="#64748b" fontSize={9}>{c.sub}</text>
                    <line x1={610} y1={c.y + 23} x2={600} y2={144} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              <rect x={20} y={328} width={550} height={22} rx={4} fill="#10b98115" />
              <text x={30} y={343} fill="#10b981" fontSize={10} fontWeight={700}>DEPENDENT SESSIONS (spawned after PRs — DAG resolution)</text>

              {[
                { x: 30, label: "🧪 QA Agent", sub: "Tests / BrowserStack / Failure classification", color: "#10b981" },
                { x: 300, label: "🔄 CI/CD Monitor", sub: "Auto-rebase / Merge gate / Retry transient", color: "#f97316" },
              ].map(function(s, i) {
                return (
                  <g key={i}>
                    <rect x={s.x} y={358} width={250} height={55} rx={10} fill="#1e293b" stroke={s.color} strokeWidth={1.5} />
                    <text x={s.x + 125} y={380} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{s.label}</text>
                    <text x={s.x + 125} y={396} textAnchor="middle" fill="#64748b" fontSize={8}>{s.sub}</text>
                    <line x1={s.x + 125} y1={358} x2={440} y2={144} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              <path d="M 155 413 L 155 438 L 92 438 L 92 252" fill="none" stroke="#f97316" strokeWidth={1.5} strokeDasharray="5,3" markerEnd="url(#arrowOrange)" />
              <text x={155} y={454} textAnchor="middle" fill="#f97316" fontSize={9}>fix loop: exponential backoff retry</text>
              <defs>
                <marker id="arrowOrange" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#f97316" />
                </marker>
              </defs>

              <rect x={600} y={378} width={260} height={78} rx={10} fill="#ef444415" stroke="#ef444440" strokeWidth={1} />
              <text x={730} y={396} textAnchor="middle" fill="#ef4444" fontSize={10} fontWeight={700}>ESCALATION RULES</text>
              <text x={730} y={412} textAnchor="middle" fill="#94a3b8" fontSize={8}>Task fails 3x → notify CC Messenger</text>
              <text x={730} y={424} textAnchor="middle" fill="#94a3b8" fontSize={8}>CI red 30min → investigate + report</text>
              <text x={730} y={436} textAnchor="middle" fill="#94a3b8" fontSize={8}>Terraform/security → ALWAYS human gate</text>
              <text x={730} y={448} textAnchor="middle" fill="#94a3b8" fontSize={8}>Critical decisions → ALWAYS human review</text>

              <rect x={20} y={475} width={840} height={130} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={1} />
              <text x={440} y={495} textAnchor="middle" fill="#64748b" fontSize={10} fontWeight={700}>CONDUCTOR PACKAGES + KNOWLEDGE + SKILLS</text>
              {[
                { x: 30, w: 115, label: "@conductor/core", sub: "Types, Store, DAG", color: "#6366f1" },
                { x: 155, w: 110, label: "@conductor/orch", sub: "Workflow Engine", color: "#3b82f6" },
                { x: 275, w: 90, label: "@conductor/cli", sub: "CLI Commands", color: "#10b981" },
                { x: 375, w: 100, label: "@conductor/bot", sub: "Hono API", color: "#a78bfa" },
                { x: 485, w: 105, label: "@conductor/runner", sub: "CI Bootstrap", color: "#f59e0b" },
                { x: 600, w: 115, label: "@conductor/fe", sub: "Web Dashboard", color: "#ec4899" },
              ].map(function(r, i) {
                return (
                  <g key={i}>
                    <rect x={r.x} y={505} width={r.w} height={40} rx={8} fill={r.color + "10"} stroke={r.color + "40"} strokeWidth={1} />
                    <text x={r.x + r.w / 2} y={521} textAnchor="middle" fill="#fff" fontSize={9} fontWeight={600}>{r.label}</text>
                    <text x={r.x + r.w / 2} y={537} textAnchor="middle" fill="#64748b" fontSize={8}>{r.sub}</text>
                  </g>
                );
              })}
              {[
                { x: 30, w: 155, label: "templates/", sub: "8 role templates", color: "#ec4899" },
                { x: 195, w: 155, label: "knowledge/", sub: "org + context + repos", color: "#f472b6" },
                { x: 360, w: 140, label: "agent-skills/", sub: "SKILL.md plugins", color: "#a78bfa" },
                { x: 510, w: 170, label: "config/", sub: "conductor.config.json", color: "#64748b" },
                { x: 690, w: 160, label: ".claude/skills/", sub: "7 conductor skills", color: "#8b5cf6" },
              ].map(function(r, i) {
                return (
                  <g key={i}>
                    <rect x={r.x} y={555} width={r.w} height={40} rx={8} fill={r.color + "10"} stroke={r.color + "40"} strokeWidth={1} />
                    <text x={r.x + r.w / 2} y={571} textAnchor="middle" fill="#fff" fontSize={9} fontWeight={600}>{r.label}</text>
                    <text x={r.x + r.w / 2} y={587} textAnchor="middle" fill="#64748b" fontSize={8}>{r.sub}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {view === "loop" && (
          <div>
            <p style={{ textAlign: "center", color: "#64748b", fontSize: 11, marginBottom: 12 }}>Click any step to see details. The workflow engine runs this tick loop continuously.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {orchSteps.map(function(s, i) {
                return (
                  <div key={s.id} onClick={function() { setLoopStep(loopStep === s.id ? null : s.id); }}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                      background: loopStep === s.id ? s.color + "20" : "#1e293b",
                      border: "1px solid " + (loopStep === s.id ? s.color : "#334155"),
                      borderRadius: 10, cursor: "pointer", transition: "all 0.2s"
                    }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: "50%", background: s.color + "20",
                      border: "2px solid " + s.color, display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 16, flexShrink: 0
                    }}>
                      {s.icon}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#fff" }}>
                        <span style={{ color: s.color, marginRight: 6 }}>Step {s.id}.</span>{s.label}
                      </div>
                      {loopStep === s.id && (
                        <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 4 }}>{s.desc}</div>
                      )}
                    </div>
                    {i < orchSteps.length - 1 && <span style={{ color: "#334155", fontSize: 16 }}>↓</span>}
                    {i === orchSteps.length - 1 && <span style={{ color: "#6366f1", fontSize: 11, fontWeight: 600 }}>TICK</span>}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <div style={{ flex: 1, padding: 12, background: "#6366f110", border: "1px solid #6366f130", borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 700, marginBottom: 4 }}>TICK INTERVAL</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  Configurable via <span style={{ color: "#fff", fontWeight: 600 }}>pollIntervalMs</span> (default 30s).
                  Each tick: process inbox/commands, resolve DAG, spawn/monitor sessions, check conflicts, gate merges.
                </div>
              </div>
              <div style={{ flex: 1, padding: 12, background: "#ef444410", border: "1px solid #ef444430", borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: "#ef4444", fontWeight: 700, marginBottom: 4 }}>CRASH RECOVERY</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  On startup: detect orphaned processes via <span style={{ color: "#fff", fontWeight: 600 }}>process_registry</span>.
                  Replay event log. Fire overdue timers. Resume interrupted workflows.
                </div>
              </div>
            </div>
          </div>
        )}

        {view === "sessions" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 4, justifyContent: "center", flexWrap: "wrap" }}>
              {[
                { label: "Loop", color: "#6366f1" },
                { label: "Parallel", color: "#3b82f6" },
                { label: "Dependent", color: "#10b981" },
                { label: "Sequential", color: "#f59e0b" },
                { label: "Triggered", color: "#a78bfa" },
              ].map(function(t) {
                return (
                  <span key={t.label} style={{ fontSize: 10, color: t.color, background: t.color + "15", padding: "2px 8px", borderRadius: 4, border: "1px solid " + t.color + "30" }}>
                    {t.label}
                  </span>
                );
              })}
            </div>
            <div style={{ padding: 8, background: "#0f172a", borderRadius: 8, marginBottom: 4 }}>
              <div style={{ fontSize: 10, color: "#64748b" }}>SESSION STATUS FLOW: <span style={{ color: "#94a3b8" }}>pending → in_progress → pr_created → review → testing → merged</span> <span style={{ color: "#ef4444" }}>| failed | blocked | cancelled</span></div>
            </div>
            {sessions.map(function(s) {
              return (
                <div key={s.id} onClick={function() { setSel(sel === s.id ? null : s.id); }}
                  style={{
                    background: sel === s.id ? s.color + "15" : "#1e293b",
                    border: "1px solid " + (sel === s.id ? s.color : "#334155"),
                    borderRadius: 10, padding: "10px 14px", cursor: "pointer"
                  }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{s.icon}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#fff" }}>{s.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{s.desc}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ fontSize: 10, background: s.color + "20", color: s.color, padding: "2px 8px", borderRadius: 4, fontWeight: 600, border: "1px solid " + s.color + "30" }}>
                        {s.runtime}
                      </span>
                      <span style={{ fontSize: 10, background: "#0f172a", color: "#94a3b8", padding: "2px 8px", borderRadius: 4 }}>
                        {s.type}
                      </span>
                    </div>
                  </div>
                  {sel === s.id && (
                    <div style={{ marginTop: 8, padding: 8, background: "#0f172a", borderRadius: 6 }}>
                      <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>SPAWN COMMAND</div>
                      <code style={{ fontSize: 11, color: "#e2e8f0", wordBreak: "break-all", lineHeight: 1.5 }}>{s.cmd}</code>
                      {s.repo !== "n/a" && (
                        <div style={{ marginTop: 6 }}>
                          <span style={{ fontSize: 10, color: "#64748b" }}>REPO: </span>
                          <span style={{ fontSize: 11, color: s.color }}>{s.repo}</span>
                        </div>
                      )}
                      {s.skills && s.skills.length > 0 && (
                        <div style={{ marginTop: 6 }}>
                          <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3 }}>SKILLS / TEMPLATES</div>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {s.skills.map(function(sk) {
                              return (
                                <span key={sk} style={{ fontSize: 10, background: "#6366f115", color: "#a5b4fc", padding: "2px 6px", borderRadius: 4, border: "1px solid #6366f130" }}>{sk}</span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {view === "packages" && <PackagesView sel={sel} setSel={setSel} />}

        {view === "ccbot" && <CCBotView />}

        {view === "timeline" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {timeline.map(function(t) {
              return (
                <div key={t.phase} style={{ background: "#1e293b", borderRadius: 12, padding: 14, borderLeft: "3px solid " + t.color }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <span style={{ background: t.color, color: "#fff", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>
                      PHASE {t.phase}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 14, color: "#fff" }}>{t.title}</span>
                    <span style={{ fontSize: 10, color: "#64748b", marginLeft: "auto" }}>Week {t.week}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {t.items.map(function(item, i) {
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#cbd5e1" }}>
                          <div style={{ width: 5, height: 5, borderRadius: "50%", background: t.color, flexShrink: 0 }} />
                          {item}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div style={{ padding: 12, background: "#22c55e10", border: "1px solid #22c55e30", borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: "#22c55e", fontWeight: 700 }}>Week 12 Target</div>
              <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                Production-ready autonomous loop: Feature request → DAG decomposition → parallel implementation across all repos → design verify → test → merge → deploy → notify.
                Event-sourced state with crash recovery. Human gates on terraform, security, and large PRs. CC Bot as conversational interface. CI Runner for hosted environments.
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 14, padding: 10, background: "#1e293b", borderRadius: 8, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {[
            { icon: "🎯", label: "Workflow Engine" },
            { icon: "🗄", label: "SQLite Event Store" },
            { icon: "💻", label: "Claude Code Sessions" },
            { icon: "📦", label: "6 Packages (Bun)" },
            { icon: "📁", label: "templates/ + knowledge/" },
            { icon: "🧠", label: "agent-skills" },
            { icon: "💬", label: "Bot Listener (Hono)" },
            { icon: "🏃", label: "CI Runner" },
          ].map(function(t) {
            return (
              <span key={t.label} style={{ fontSize: 10, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                {t.icon} {t.label}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
