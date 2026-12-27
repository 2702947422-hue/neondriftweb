
  /* =========================================================
     13b. 主菜单：模块化面板（车手 / 车库 / 改装 / 赛道 / 对战 / 设置）
     ========================================================= */
  const MENU_PANES = ['driver', 'garage', 'tune', 'track', 'versus', 'rank', 'ach', 'setting'];
  let menuPane = 'driver';
  let lookEditing = false;   // 车手档案右栏：正在编辑形象（左边展示台实时预览）

  const CAR_BLURB = {
    sports: ['NEON GT', '均衡跑车', '起步轻快、转向中性，加速与极速都不吃亏，最稳的万金油。'],
    g: ['G 63 AMG', '豪华 · 越野 SUV', '2026 全新 G63 高模：经典方盒子车身、原厂轮毂与灯组细节，低速扭矩足、车身沉稳，撞墙也不怎么掉速。'],
    f: ['F8 TRIBUTO', '意大利超跑', '中高速爆发最强，抓地也好，出弯一脚就能甩开。'],
    f488: ['488 PISTA', '法拉利 · 赛道特化', '2026 全新高模：赛道红车身、激进空气动力学套件与原厂轮毂细节；V8 涡轮响应极快，弯道抓地和车身稳定都向限定车看齐。'],
    t: ['MODEL 3', '纯电轿车', '电门响应最快，前段加速最猛，极速略吃亏，适合短图刷时间。'],
    l: ['AVENTADOR', '限定 · 兰博基尼', '全图通关且每图达标才解锁：加速、极速、抓地、稳定全面抬升。'],
    f12: ['F12 BERLINETTA', '限定 · 法拉利 V12', '前置 V12 长车头 GT：全图通关且每图达标解锁，极速再上一档、车身更稳。'],
    evo: ['ALFA EVO', '顶级 · 意大利概念', '中置概念超跑，全车最高等级：低趴姿态、门后大侧面进气槽、双刀尾翼；加速、极速、抓地、稳定四项全满。'],
    lcr: ['REVUELTO', '典藏 · 兰博基尼', '2026 全新旗舰高模 + 4K 原厂烘焙贴图：全图达标后再用游戏币解锁；加速、极速、抓地全面抬升，车身最稳。'],
    lsv: ['REVUELTO SV', '典藏 · 兰博基尼 SV', '2026-12-25 新增的第二台兰博高模：独立车漆、独立改装存档，曼蒂斯绿出厂色；动力与抓地再抬一档，是全车库最快的一台。'],
    hr: ['幻 刃', '概念 · APOLLO EVO', '2026-12-27 新增：Apollo Project EVO「2022 updated」低模版，全车 5.5 万面、原厂彩色涂装（熔岩橙 + 青蓝渐变）原样保留；低趴宽体加贯穿尾灯，加速、极速、抓地三项为全车库最高。'],
    f1: ['SF-26', 'F1 · 方程式赛车', '2026-12-27 新增：Ferrari 2026 赛季 F1 赛车（开轮式单座），27.2 万面高模、原厂赞助涂装与细长尾翼；零百最快、下压力最强，靠抓地和转向吃弯，直线极速也压得住全场。']
  };

  const AVATAR_SVG = '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="avG" x1="14" y1="8" x2="50" y2="56">' +
    '<stop offset="0" stop-color="#eafcff"/><stop offset="0.42" stop-color="#7ceeff"/>' +
    '<stop offset="1" stop-color="#ff8fc8"/></linearGradient></defs>' +
    '<path d="M32 6c12 0 20 8.6 20 21v8.6c0 7-3 12.6-8 16.1l-1.5 4.4c-.4 1.2-1.4 1.9-2.8 1.9H24.3c-1.4 0-2.4-.7-2.8-1.9L20 51.7c-5-3.5-8-9.1-8-16.1V27C12 14.6 20 6 32 6Z" ' +
    'stroke="url(#avG)" stroke-width="2.6" stroke-linejoin="round" fill="rgba(8,5,18,.45)"/>' +
    '<path d="M18.2 24.4h27.6c1 0 1.8.8 1.8 1.8v6.6c0 1-.8 1.8-1.8 1.8H18.2c-1 0-1.8-.8-1.8-1.8v-6.6c0-1 .8-1.8 1.8-1.8Z" ' +
    'fill="url(#avG)" opacity="0.85"/>' +
    '<path d="M19.6 26.6h10.2l-2.9 6.2h-7.3z" fill="#ffffff" opacity="0.5"/>' +
    '<path d="M32 8.6v13.2" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>' +
    '<path d="M26.4 45.6h11.2" stroke="url(#avG)" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/></svg>';

  function pcellHtml(k, v, cls, sub) {
    return '<div class="pcell' + (cls ? ' ' + cls : '') + '"><div class="k">' + k + '</div>' +
      '<div class="v">' + v + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';
  }

  function driverTitle() {
    const n = trackKeys().length;
    const d = doneCount(), f = fastCount();
    if (n && f >= n) return '全图达标 · 霓虹传奇';
    if (n && d >= n) return '全图通关 · 弯道猎手';
    if (d >= 3) return '老练车手 · 稳步推进';
    if (d >= 1) return '街头新星 · 初露锋芒';
    return '新手车手 · 别撞墙就行';
  }
