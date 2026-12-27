  // ===== 版本号 =====
  // 每次发版只改这两行：菜单左上角和控制台都从这里取，用户报问题时报版本号就能确认跑的是哪一版。
  const ND_VERSION = 'v1.27.0';
  const ND_BUILD = '2026-12-27';
  (function initVersionTag() {
    const el = document.getElementById('ndVer');
    if (el) el.textContent = ND_VERSION + ' · ' + ND_BUILD;
    console.log('[NEON DRIFT] ' + ND_VERSION + ' build ' + ND_BUILD);
    window.ND_VERSION = ND_VERSION;
    window.ND_BUILD = ND_BUILD;
  })();

