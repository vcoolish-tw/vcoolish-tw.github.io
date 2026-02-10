import { useState } from "react";

const views = ["architecture", "loop", "sessions", "ccbot", "timeline"];

const orchSteps = [
  { id: 1, label: "Check Inbox", icon: "📥", desc: "Read new feature requests from .orchestra/inbox/", color: "#8b5cf6" },
  { id: 2, label: "Check CC Commands", icon: "💬", desc: "Read human commands from .orchestra/commands/ (fix, retry, deploy, merge, status, freeform)", color: "#a78bfa" },
  { id: 3, label: "Decompose", icon: "🧠", desc: "Claude Opus breaks feature into task DAG with dependencies", color: "#6366f1" },
  { id: 4, label: "Spawn PM", icon: "📋", desc: "Cowork + Shortcut MCP: create Epic + Stories", color: "#a78bfa" },
  { id: 5, label: "Spawn Code Sessions", icon: "⚡", desc: "Parallel Claude Code sessions per repo, loading skills from trustwallet/agent-skills", color: "#3b82f6" },
  { id: 6, label: "Poll State", icon: "👁", desc: "Read .orchestra/state/*.json every 30s for progress", color: "#0ea5e9" },
  { id: 7, label: "Design Verify", icon: "🎨", desc: "Cowork + Figma MCP: compare implementation vs specs", color: "#ec4899" },
  { id: 8, label: "QA Tests", icon: "🧪", desc: "Claude Code QA session + BrowserStack MCP: run and verify", color: "#10b981" },
  { id: 9, label: "Fix Loop", icon: "🔁", desc: "Route failures back to implementation sessions for fixes", color: "#f97316" },
  { id: 10, label: "Merge Gate", icon: "✅", desc: "gh pr merge --squash when all checks pass", color: "#22c55e" },
  { id: 11, label: "Notify CC Thread", icon: "💬", desc: "Post results back to originating CC Messenger thread", color: "#a78bfa" },
];

const sessions = [
  { id: "orch", name: "orchestrator", runtime: "Claude Code", type: "loop", repo: "~/orchestra/", desc: "Main loop: spawns and monitors all other sessions", color: "#6366f1", icon: "🎯",
    cmd: "claude --session orchestrator --cwd ~/orchestra/ --system-prompt CLAUDE.md --resume",
    skills: ["tw-orchestrator", "pr-lifecycle", "cc-messenger"] },
  { id: "mobile", name: "mobile-fe-{feature}", runtime: "Claude Code", type: "parallel", repo: "mobile-monorepo", desc: "RN + TSDK + Android + iOS implementation", color: "#3b82f6", icon: "📱",
    cmd: "claude --session mobile-fe-swap --cwd ~/repos/mobile-monorepo -p \"Use mobile-rn skill...\" --print &",
    skills: ["mobile-rn", "mobile-android", "mobile-ios", "pr-lifecycle", "copilot-review"] },
  { id: "ext", name: "ext-fe-{feature}", runtime: "Claude Code", type: "parallel", repo: "extension-wallet", desc: "Chrome extension implementation", color: "#0ea5e9", icon: "🧩",
    cmd: "claude --session ext-fe-swap --cwd ~/repos/extension-wallet -p \"Use extension-chrome skill...\" --print &",
    skills: ["extension-chrome", "pr-lifecycle", "copilot-review"] },
  { id: "back", name: "backend-{feature}", runtime: "Claude Code", type: "parallel", repo: "backend-*", desc: "API services implementation", color: "#14b8a6", icon: "⚙️",
    cmd: "claude --session backend-swap --cwd ~/repos/backend-service -p \"Use backend-fastapi skill...\" --print &",
    skills: ["backend-fastapi", "pr-lifecycle", "copilot-review"] },
  { id: "infra", name: "infra-{feature}", runtime: "Claude Code", type: "sequential", repo: "platform-gitops + terraform", desc: "Deployment configs and infra (human-gated)", color: "#f59e0b", icon: "☁️",
    cmd: "claude --session infra-swap --cwd ~/repos/platform-gitops -p \"Use infra-gitops skill...\" --print &",
    skills: ["infra-gitops", "infra-terraform", "pr-lifecycle"] },
  { id: "qa", name: "qa-{feature}", runtime: "Claude Code", type: "dependent", repo: "mobile-monorepo", desc: "Automation tests + BrowserStack MCP", color: "#10b981", icon: "🧪",
    cmd: "claude --session qa-swap --cwd ~/repos/mobile-monorepo -p \"Use qa-browserstack skill...\" --print &",
    skills: ["qa-browserstack", "qa-detox", "cicd-github-actions"] },
  { id: "cicd", name: "cicd-monitor", runtime: "Claude Code", type: "loop", repo: "~/orchestra/", desc: "Polls GitHub Actions, gates merges", color: "#f97316", icon: "🔄",
    cmd: "claude --session cicd-monitor -p \"Use cicd-github-actions skill...\" --print &",
    skills: ["cicd-github-actions", "pr-lifecycle"] },
  { id: "pm", name: "pm-agent", runtime: "Cowork", type: "triggered", repo: "n/a", desc: "Shortcut MCP: stories, epics, tracking", color: "#8b5cf6", icon: "📋",
    cmd: "Cowork task: Read .orchestra/tasks/ then create Shortcut stories via MCP",
    skills: ["shortcut-pm"] },
  { id: "design", name: "design-verifier", runtime: "Cowork", type: "triggered", repo: "n/a", desc: "Figma MCP: spec comparison, deviation reports", color: "#ec4899", icon: "🎨",
    cmd: "Cowork task: Fetch Figma specs then compare with PR screenshots",
    skills: ["figma-verify"] },
  { id: "comms", name: "comms-agent", runtime: "Cowork", type: "triggered", repo: "n/a", desc: "CC Messenger Bot: status updates and alerts", color: "#a78bfa", icon: "💬",
    cmd: "Cowork task: Read .orchestra/state/ then POST to CC Messenger webhook",
    skills: ["cc-messenger"] },
];

const timeline = [
  { week: "1-2", phase: "A", title: "Orchestrator Core", color: "#6366f1", items: [
    "Set up ~/orchestra/ directory + state schema",
    "Write CLAUDE.md for orchestrator loop",
    "Write CLAUDE.md per repository",
    "Build prompt templates per agent type",
    "Test: single session to single PR"
  ]},
  { week: "3-4", phase: "B", title: "Parallel Sessions", color: "#3b82f6", items: [
    "Parallel spawning with --print background mode",
    "DAG dependency resolution",
    "Shortcut MCP via Cowork",
    "CC Messenger bot webhook (bidirectional)",
    "Test: parallel across 2+ repos"
  ]},
  { week: "5-6", phase: "C", title: "Review and Verify Loop", color: "#ec4899", items: [
    "Copilot review polling (gh pr checks --watch)",
    "Auto-address Copilot comments then push",
    "Figma MCP design verification via Cowork",
    "Design deviation then fix then re-verify cycle"
  ]},
  { week: "7-8", phase: "D", title: "Testing and CI Loop", color: "#10b981", items: [
    "BrowserStack MCP integration",
    "QA agent test generation templates",
    "Failure classification (flaky vs real)",
    "Failure then fix then re-test iteration"
  ]},
  { week: "9-10", phase: "E", title: "Merge and Deploy", color: "#f97316", items: [
    "CI/CD monitor merge gating",
    "Gitops updates post-merge",
    "Human approval gates for terraform",
    "End-to-end: request to deploy to notify"
  ]},
  { week: "11-12", phase: "F", title: "Hardening", color: "#22c55e", items: [
    "Session crash recovery",
    "Cost tracking and rate limiting",
    "Monitoring dashboard",
    "Stress test with 3+ features"
  ]},
];

const ccCommands = [
  { cmd: "Implement [feature]", icon: "🚀", desc: "Full orchestra pipeline: decompose, stories, parallel sessions, test, merge, deploy", example: "Implement dark mode for swap screen", color: "#6366f1" },
  { cmd: "Fix [issue] on [PR/repo]", icon: "🔧", desc: "Spawns targeted Claude Code session: read PR, read CI logs, diagnose, fix, push", example: "Fix the crash on PR #891 in mobile-monorepo", color: "#ef4444" },
  { cmd: "Status", icon: "📊", desc: "Returns summary of all active features, sessions, PRs, test results, and blockers", example: "What is the status of the swap feature?", color: "#0ea5e9" },
  { cmd: "Retry tests on [PR]", icon: "🔁", desc: "Re-triggers QA agent for the specified PR with BrowserStack MCP", example: "Retry browserstack tests on extension PR #67", color: "#f97316" },
  { cmd: "Deploy [service] to [env]", icon: "📦", desc: "Triggers Infra Agent to update platform-gitops for the target environment", example: "Deploy backend-swap to staging", color: "#22c55e" },
  { cmd: "Merge [PR]", icon: "🔀", desc: "Force-triggers merge check, still respects all gates (CI, review, tests)", example: "Merge PR #891 if checks pass", color: "#a78bfa" },
  { cmd: "Stop [feature/session]", icon: "⏹", desc: "Gracefully terminates all active sessions for a feature", example: "Stop the swap feature work", color: "#64748b" },
  { cmd: "Freeform message", icon: "💭", desc: "Claude interprets intent and routes to the best action automatically", example: "The auth flow looks broken on Android, can you look?", color: "#ec4899" },
];

const ccThread = [
  { sender: "human", name: "Stan", msg: "Fix the failing test on PR #891" },
  { sender: "bot", msg: "Looking into PR #891 now..." },
  { sender: "bot", msg: "Found it. Swap validation test expected 0.01 but got 0.001. Decimal precision issue. Fixing..." },
  { sender: "bot", msg: "Pushed fix to feature/token-swap. CI re-running." },
  { sender: "human", name: "Stan", msg: "Also add a test for the edge case with 0 amount" },
  { sender: "bot", msg: "Adding edge case test for zero amount..." },
  { sender: "bot", msg: "Added test_swap_zero_amount. All 48 tests passing." },
  { sender: "human", name: "Stan", msg: "Great, merge it" },
  { sender: "bot", msg: "Merging PR #891... Done. Merged and deployed to staging." },
];

const flowSteps = ["CC Messenger", "Bot Listener", ".orchestra/commands/", "Orchestrator", "Claude Code Session", "Reply to Thread"];

function CCBotView() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ background: "#1e293b", borderRadius: 12, padding: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 4 }}>CC Messenger Bot - Bidirectional Interface</div>
        <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 10 }}>DM or @mention the bot. It classifies your intent, routes to the orchestrator, and replies in the same thread.</div>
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
                  {!isHuman && <div style={{ fontSize: 9, color: "#a78bfa", marginBottom: 2 }}>Orchestra Bot</div>}
                  {m.msg}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 10, padding: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>FLOW: Human message to Orchestra action to Thread reply</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          {flowSteps.map(function(s, i) {
            return (
              <span key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 10, color: "#e2e8f0", background: "#1e293b", padding: "3px 8px", borderRadius: 4 }}>{s}</span>
                {i < flowSteps.length - 1 && <span style={{ fontSize: 10, color: "#6366f1" }}>-&gt;</span>}
              </span>
            );
          })}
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
          🎯 AI Agent Orchestra
        </h1>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: 12, margin: "0 0 14px" }}>
          Claude Code + Cowork + Agent Skills Runtime
        </p>

        <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 14, flexWrap: "wrap" }}>
          {views.map(function(v) {
            var labels = { architecture: "🏗 Architecture", loop: "🔄 Orchestrator Loop", sessions: "💻 Sessions", ccbot: "💬 CC Bot", timeline: "📅 Timeline" };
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
            <svg viewBox="0 0 880 580" style={{ width: "100%", borderRadius: 12, background: "#0f172a" }}>
              <rect x={280} y={12} width={320} height={70} rx={12} fill="#1e293b" stroke="#6366f1" strokeWidth={2} />
              <text x={440} y={36} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700}>🎯 Orchestrator (Claude Code Loop)</text>
              <text x={440} y={54} textAnchor="middle" fill="#94a3b8" fontSize={10}>Spawns sessions - Manages DAG - Monitors state</text>
              <text x={440} y={68} textAnchor="middle" fill="#6366f1" fontSize={9}>claude --session orchestrator --resume</text>

              <rect x={340} y={100} width={200} height={36} rx={8} fill="#1e293b" stroke="#f59e0b" strokeWidth={1} strokeDasharray="4,3" />
              <text x={440} y={122} textAnchor="middle" fill="#f59e0b" fontSize={10}>📁 .orchestra/state/*.json</text>
              <line x1={440} y1={82} x2={440} y2={100} stroke="#f59e0b" strokeWidth={1} strokeDasharray="3,3" />

              <rect x={20} y={155} width={520} height={22} rx={4} fill="#3b82f615" />
              <text x={30} y={170} fill="#3b82f6" fontSize={10} fontWeight={700}>CLAUDE CODE SESSIONS (parallel --print &amp;)</text>

              {[
                { x: 30, label: "📱 Mobile FE", sub: "mobile-monorepo", color: "#3b82f6" },
                { x: 165, label: "🧩 Extension FE", sub: "extension-wallet", color: "#0ea5e9" },
                { x: 300, label: "⚙️ Backend", sub: "backend-*", color: "#14b8a6" },
                { x: 435, label: "☁️ Infra", sub: "gitops + terraform", color: "#f59e0b" },
              ].map(function(s, i) {
                return (
                  <g key={i}>
                    <rect x={s.x} y={186} width={125} height={58} rx={10} fill="#1e293b" stroke={s.color} strokeWidth={1.5} />
                    <text x={s.x + 62} y={208} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{s.label}</text>
                    <text x={s.x + 62} y={224} textAnchor="middle" fill="#64748b" fontSize={9}>{s.sub}</text>
                    <text x={s.x + 62} y={238} textAnchor="middle" fill={s.color} fontSize={8}>claude --session</text>
                    <line x1={s.x + 62} y1={186} x2={440} y2={136} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              {[
                { x: 30, label: "🐙 gh CLI", sub: "PR create/merge", color: "#6b7280" },
                { x: 165, label: "🤖 Copilot", sub: "Review comments", color: "#1a7f37" },
                { x: 300, label: "▶️ GH Actions", sub: "CI/CD builds", color: "#2088ff" },
                { x: 435, label: "🧪 BrowserStack", sub: "MCP tests", color: "#f97316" },
              ].map(function(t, i) {
                return (
                  <g key={i}>
                    <rect x={t.x} y={262} width={125} height={40} rx={8} fill={t.color + "15"} stroke={t.color + "40"} strokeWidth={1} />
                    <text x={t.x + 62} y={278} textAnchor="middle" fill="#e2e8f0" fontSize={10} fontWeight={600}>{t.label}</text>
                    <text x={t.x + 62} y={292} textAnchor="middle" fill="#64748b" fontSize={9}>{t.sub}</text>
                  </g>
                );
              })}

              <rect x={600} y={155} width={260} height={22} rx={4} fill="#a78bfa15" />
              <text x={610} y={170} fill="#a78bfa" fontSize={10} fontWeight={700}>COWORK TASKS (triggered by orchestrator)</text>

              {[
                { y: 186, label: "📋 PM Agent", sub: "Shortcut MCP", color: "#8b5cf6" },
                { y: 250, label: "🎨 Design Verifier", sub: "Figma MCP", color: "#ec4899" },
                { y: 314, label: "💬 CC Bot (bidirectional)", sub: "CC Messenger API", color: "#a78bfa" },
              ].map(function(c, i) {
                return (
                  <g key={i}>
                    <rect x={610} y={c.y} width={240} height={50} rx={10} fill="#1e293b" stroke={c.color} strokeWidth={1.5} />
                    <text x={730} y={c.y + 22} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{c.label}</text>
                    <text x={730} y={c.y + 38} textAnchor="middle" fill="#64748b" fontSize={9}>{c.sub}</text>
                    <line x1={610} y1={c.y + 25} x2={600} y2={136} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              <rect x={20} y={318} width={550} height={22} rx={4} fill="#10b98115" />
              <text x={30} y={333} fill="#10b981" fontSize={10} fontWeight={700}>DEPENDENT SESSIONS (spawned after PRs created)</text>

              {[
                { x: 30, label: "🧪 QA Agent", sub: "Write tests / BrowserStack / Parse results", color: "#10b981" },
                { x: 300, label: "🔄 CI/CD Monitor", sub: "Poll checks / Gate merge / gh pr merge", color: "#f97316" },
              ].map(function(s, i) {
                return (
                  <g key={i}>
                    <rect x={s.x} y={350} width={250} height={55} rx={10} fill="#1e293b" stroke={s.color} strokeWidth={1.5} />
                    <text x={s.x + 125} y={372} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{s.label}</text>
                    <text x={s.x + 125} y={388} textAnchor="middle" fill="#64748b" fontSize={9}>{s.sub}</text>
                    <line x1={s.x + 125} y1={350} x2={440} y2={136} stroke="#334155" strokeWidth={0.8} strokeDasharray="3,3" />
                  </g>
                );
              })}

              <path d="M 155 405 L 155 430 L 92 430 L 92 244" fill="none" stroke="#f97316" strokeWidth={1.5} strokeDasharray="5,3" markerEnd="url(#arrowOrange)" />
              <text x={155} y={446} textAnchor="middle" fill="#f97316" fontSize={9}>fix loop: failures route back</text>
              <defs>
                <marker id="arrowOrange" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#f97316" />
                </marker>
              </defs>

              <rect x={20} y={465} width={840} height={100} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={1} />
              <text x={440} y={485} textAnchor="middle" fill="#64748b" fontSize={10} fontWeight={700}>REPOSITORIES + SKILLS + KNOWLEDGE</text>
              {[
                { x: 30, w: 135, label: "mobile-monorepo", sub: "RN / Android / iOS", color: "#3b82f6" },
                { x: 175, w: 120, label: "extension-wallet", sub: "Chrome Extension", color: "#0ea5e9" },
                { x: 305, w: 95, label: "backend-*", sub: "API Services", color: "#14b8a6" },
                { x: 410, w: 110, label: "platform-gitops", sub: "Deploy Configs", color: "#f59e0b" },
                { x: 530, w: 80, label: "terraform", sub: "EKS + Infra", color: "#f59e0b" },
                { x: 620, w: 105, label: "agent-skills", sub: "SKILL.md plugins", color: "#a78bfa" },
                { x: 735, w: 115, label: "eng-knowledge", sub: "Shared context", color: "#f472b6" },
              ].map(function(r, i) {
                return (
                  <g key={i}>
                    <rect x={r.x} y={495} width={r.w} height={55} rx={8} fill={r.color + "10"} stroke={r.color + "40"} strokeWidth={1} />
                    <text x={r.x + r.w / 2} y={515} textAnchor="middle" fill="#fff" fontSize={10} fontWeight={600}>{r.label}</text>
                    <text x={r.x + r.w / 2} y={530} textAnchor="middle" fill="#64748b" fontSize={8}>{r.sub}</text>
                    <text x={r.x + r.w / 2} y={543} textAnchor="middle" fill={r.color} fontSize={7}>CLAUDE.md</text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {view === "loop" && (
          <div>
            <p style={{ textAlign: "center", color: "#64748b", fontSize: 11, marginBottom: 12 }}>Click any step to see details. The orchestrator runs this loop continuously.</p>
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
                    {i === orchSteps.length - 1 && <span style={{ color: "#6366f1", fontSize: 11, fontWeight: 600 }}>LOOP</span>}
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 12, padding: 12, background: "#6366f110", border: "1px solid #6366f130", borderRadius: 10 }}>
              <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 700, marginBottom: 4 }}>LOOP TIMING</div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>
                Orchestrator polls every <span style={{ color: "#fff", fontWeight: 600 }}>30 seconds</span>.
                Each cycle checks inbox + CC commands, spawns ready tasks, polls state, and handles completions.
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
                { label: "Triggered (Cowork)", color: "#a78bfa" },
              ].map(function(t) {
                return (
                  <span key={t.label} style={{ fontSize: 10, color: t.color, background: t.color + "15", padding: "2px 8px", borderRadius: 4, border: "1px solid " + t.color + "30" }}>
                    {t.label}
                  </span>
                );
              })}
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
                      <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>COMMAND</div>
                      <code style={{ fontSize: 11, color: "#e2e8f0", wordBreak: "break-all", lineHeight: 1.5 }}>{s.cmd}</code>
                      {s.repo !== "n/a" && (
                        <div style={{ marginTop: 6 }}>
                          <span style={{ fontSize: 10, color: "#64748b" }}>REPO: </span>
                          <span style={{ fontSize: 11, color: s.color }}>{s.repo}</span>
                        </div>
                      )}
                      {s.skills && s.skills.length > 0 && (
                        <div style={{ marginTop: 6 }}>
                          <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3 }}>SKILLS (from trustwallet/agent-skills)</div>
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
                Full autonomous loop: Feature request, parallel implementation across all repos, design verify, test, merge, deploy, notify. With human gates on security-sensitive changes. CC Bot as conversational interface for on-demand commands.
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 14, padding: 10, background: "#1e293b", borderRadius: 8, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {[
            { icon: "🎯", label: "Claude Code (Orchestrator)" },
            { icon: "💻", label: "Claude Code (Sessions)" },
            { icon: "🖥", label: "Cowork (Tasks)" },
            { icon: "📁", label: ".orchestra/ (State)" },
            { icon: "🧠", label: "trustwallet/agent-skills" },
            { icon: "📚", label: "engineering-knowledge" },
            { icon: "💬", label: "CC Bot (Bidirectional)" },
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
