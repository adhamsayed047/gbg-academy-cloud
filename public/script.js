const $ = (id) => document.getElementById(id);

function formatUptime(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

async function loadInfo() {
  try {
    const info = await (await fetch('/api/info', { cache: 'no-store' })).json();
    $('infoVersion').textContent = 'v' + info.version;
    $('infoStatus').textContent = info.status;
    $('infoInstance').textContent = info.instance;
    $('infoNode').textContent = info.node;
    $('infoUptime').textContent = formatUptime(info.uptimeSeconds);
  } catch (e) {
    $('infoInstance').textContent = 'unavailable';
  }

  try {
    const h = await fetch('/health', { cache: 'no-store' });
    $('infoHealth').textContent = h.ok ? '● Healthy' : '● Unhealthy';
  } catch (e) {
    $('infoHealth').textContent = '● Unreachable';
  }
}

$('refreshBtn').addEventListener('click', loadInfo);
loadInfo();
setInterval(loadInfo, 15000);
