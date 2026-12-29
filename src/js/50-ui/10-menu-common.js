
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
    lsv: ['REVUELTO SV', '典藏 · 兰博基尼 SV', '2026-12-25 新增的第二台兰博高模：独立车漆、独立改装存档，曼蒂斯绿出厂色；动力与抓地再抬一档，是全车库最快的一台。'],
    hr: ['幻 刃', '概念 · APOLLO EVO', '2026-12-27 新增：Apollo Project EVO「2022 updated」低模版，全车 5.5 万面、原厂彩色涂装（熔岩橙 + 青蓝渐变）原样保留；低趴宽体加贯穿尾灯，加速、极速、抓地三项为全车库最高。'],
    f1: ['SF-26', 'F1 · 方程式赛车', '2026-12-27 新增：Ferrari 2026 赛季 F1 赛车（开轮式单座），27.2 万面高模、原厂赞助涂装与细长尾翼；零百最快、下压力最强，靠抓地和转向吃弯，直线极速也压得住全场。'],
    p1: ['迈凯伦 P1', '英伦 · 混动超跑', '2026-12-27 新增：McLaren P1 高模，33 件车壳 / 26 张原厂贴图、内嵌玻璃与前后灯组；低趴宽体配主动尾翼，混动扭矩起步即顶，弯道抓地与车身稳定向限定车看齐。'],
    p1gtr: ['P1 GTR', '赛道 · 混动限量', '2026-12-27 新增：McLaren P1 GTR 高模，34 件车壳 / 原厂赛道涂装贴花、内嵌玻璃与前后灯组；固定大尾翼 + 加宽碳纤空力件，混动扭矩更狠，底盘抓地与车身稳定是当前车库最强。'],
    p911: ['911 GT3 RS', '保时捷 · 自吸赛道', '2026-12-28 新增：Porsche 911 GT3 RS Weissach 高模，保留卫红底漆、黑色机盖、碳纤空力件与原厂拉花；前窄后宽赛道胎、极端尾翼和高转速自吸输出，弯道抓地与转向响应尤其锐利。'],
    f80: ['F80', '法拉利 · 新一代旗舰', '2026-12-28 新增：Ferrari F80 高模，罗索红底漆配整车碳纤空力件、贯穿式前后灯带与原厂跃马标；中置混动 V6 爆发最猛，起步到出弯一路推，抓地与车身稳定都压得住大直道。'],
    sf90: ['SF90 XX', '法拉利 · 混动旗舰', '2026-12-28 新增：Ferrari SF90 XX Stradale 高模，亮法拉利红车漆配碳纤机盖与固定大尾翼，车尾贯穿灯带；三电机 + V8 混动，起步弹射和出弯抓地都极狠，直线与弯道都很全能。'],
    tesla: ['TESLA ROADSTER', '纯电 · 概念超跑', '2026-12-29 新增：Tesla Roadster 概念车高模，31 万面车壳保留原厂玻璃座舱、碳纤空力件与贯穿尾灯；三电机纯电四驱，零百最猛（起步即满扭矩），极速与抓地同时在线，弯道靠低重心吃线。'],
    cybertruck: ['CYBERTRUCK', '纯电 · 硬派皮卡', '2026-12-29 新增：Tesla Cybertruck 高模，不锈钢折面车身、贯穿式前后灯带、黑色轮眉包围与敞开货斗；三电机四驱起步扭矩巨大，车身重朗但底盘扎实，撞墙掉速少、稳得住。']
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
