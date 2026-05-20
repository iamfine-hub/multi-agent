const POLL_INTERVAL = 2000; // 2 秒轮询

const state = {
  plan: null,
  agents: {},
  dispatch: null,
  brief: '',
  events: [],
  startTime: Date.now()
};

async function fetchJSON(path) {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function loadPlan() {
  state.plan = await fetchJSON('../orchestrator/plan.json');
}

async function loadDispatch() {
  state.dispatch = await fetchJSON('../orchestrator/dispatch.json');
}

async function loadAgents() {
  if (!state.plan || !state.plan.agents) return;
  for (const agent of state.plan.agents) {
    const status = await fetchJSON(`../agents/${agent.agent_id}/status.json`);
    if (status) {
      // 检测状态变化，记录事件
      const prev = state.agents[agent.agent_id];
      if (!prev || prev.status !== status.status) {
        const statusText = {
          running: '启动',
          completed: '完成',
          failed: '失败',
          timeout: '超时',
          retrying: '重试中',
          pending: '等待中'
        };
        state.events.push({
          agent_id: status.agent_id,
          status: status.status,
          time: new Date().toISOString(),
          text: `${status.agent_id} (${status.role}) ${statusText[status.status] || status.status}`
        });
      }
      state.agents[agent.agent_id] = status;
    }
  }
}

function renderBrief() {
  const el = document.getElementById('brief-content');
  if (state.plan && state.plan.requirement_brief) {
    el.textContent = state.plan.requirement_brief;
  } else {
    el.textContent = '等待任务分配...';
  }
}

function renderOverview() {
  const agents = state.plan?.agents || [];
  const total = agents.length;
  const statuses = Object.values(state.agents);
  const completed = statuses.filter(a => a.status === 'completed').length;
  const running = statuses.filter(a => a.status === 'running').length;
  const failed = statuses.filter(a => a.status === 'failed' || a.status === 'timeout').length;
  const pending = total - completed - running - failed;

  document.getElementById('task-name').textContent = state.plan?.objective || '—';

  let statusLabel = '等待中';
  let statusClass = 'pending';
  if (running > 0) { statusLabel = '运行中'; statusClass = 'running'; }
  else if (completed === total && total > 0) { statusLabel = '已完成'; statusClass = 'completed'; }
  else if (failed > 0) { statusLabel = '已失败'; statusClass = 'failed'; }

  document.getElementById('task-status').textContent = statusLabel;
  document.getElementById('task-status').className = `status-badge ${statusClass}`;
  document.getElementById('task-duration').textContent = `${Math.floor((Date.now() - state.startTime) / 1000)}s`;

  const progress = total > 0 ? Math.round(((completed + failed) / total) * 100) : 0;
  document.getElementById('progress-fill').style.width = `${progress}%`;

  const totalTokens = statuses.reduce((sum, a) => sum + (a.metrics?.estimated_tokens || 0), 0);
  document.getElementById('agent-summary').innerHTML = `${total} | ✅${completed} ▶️${running} ⏳${pending} ❌${failed}`;
  document.getElementById('token-summary').textContent = totalTokens.toLocaleString();
}

function renderAgentCards() {
  const container = document.getElementById('cards-container');
  const agents = state.plan?.agents || [];

  if (agents.length === 0) {
    container.innerHTML = '<p class="empty-state">暂无活跃 agent</p>';
    return;
  }

  let html = '';
  for (const agent of agents) {
    const s = state.agents[agent.agent_id];
    const status = s?.status || 'pending';
    const progress = s?.progress;
    const progressPct = progress && progress.total_steps > 0
      ? Math.round((progress.step_index / progress.total_steps) * 100)
      : 0;
    const duration = s?.metrics?.duration_seconds || 0;
    let statusDisplay = status;
    if (s?.retry_count > 0) statusDisplay += ` (重试 ${s.retry_count}/${s.retry_policy?.max_retries || 3})`;
    const errorInfo = s?.error ? `<div style="color:#f87171;font-size:11px;margin-top:4px">⚠ ${s.error}</div>` : '';

    // 找依赖信息
    const deps = state.plan?.dependencies?.filter(d => d.to === agent.agent_id) || [];
    const depInfo = deps.length > 0
      ? `<div><span class="label">依赖:</span> ${deps.map(d => d.from).join(', ')}</div>`
      : '';

    html += `
      <div class="agent-card ${status}">
        <div class="agent-card-header">
          <span class="agent-id">${agent.agent_id}</span>
          <span class="agent-role">${agent.role}</span>
        </div>
        <div class="agent-progress">
          <div class="agent-progress-fill" style="width: ${progressPct}%"></div>
        </div>
        <div class="agent-details">
          <div><span class="label">技能:</span> ${agent.skill}</div>
          <div><span class="label">状态:</span> <span class="status-badge ${status}">${statusDisplay}</span></div>
          <div><span class="label">进度:</span> ${progress ? `${progress.current_step} (${progress.step_index}/${progress.total_steps})` : '—'}</div>
          <div><span class="label">耗时:</span> ${duration}s</div>
          ${depInfo}
          ${errorInfo}
        </div>
      </div>
    `;
  }
  container.innerHTML = html;
}

function renderTimeline() {
  const el = document.getElementById('timeline-content');
  if (state.events.length === 0) {
    el.innerHTML = '<p class="empty-state">暂无事件</p>';
    return;
  }
  let html = '';
  const events = state.events.slice(-30);
  for (const e of events) {
    const time = e.time ? new Date(e.time).toLocaleTimeString() : '—';
    html += `<div class="timeline-event">
      <span class="timeline-time">${time}</span>
      <span class="timeline-text">${e.text}</span>
    </div>`;
  }
  el.innerHTML = html;
}

async function refresh() {
  await loadPlan();
  await loadDispatch();
  await loadAgents();
  renderBrief();
  renderOverview();
  renderAgentCards();
  renderTimeline();
}

// 启动轮询
refresh();
setInterval(refresh, POLL_INTERVAL);
