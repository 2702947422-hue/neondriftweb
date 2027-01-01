  // ===== 版本号 =====
  // 每次发版只改这两行：菜单左上角和控制台都从这里取，用户报问题时报版本号就能确认跑的是哪一版。
  const ND_VERSION = 'v1.39.15';
  const ND_BUILD = '2027-01-01';
  (function initVersionTag() {
    const el = document.getElementById('ndVer');
    if (el) el.textContent = ND_VERSION + ' · ' + ND_BUILD;
    console.log('[NEON DRIFT] ' + ND_VERSION + ' build ' + ND_BUILD);
    window.ND_VERSION = ND_VERSION;
    window.ND_BUILD = ND_BUILD;
  })();
  // 素材网址的版本后缀：取文件内容 MD5 的前 10 位（清单 MEDIA_FILES 由 tools/build.mjs 生成）
  const mediaVersion = (name) => '?v=' + MEDIA_FILES[name].md5.slice(0, 10);


