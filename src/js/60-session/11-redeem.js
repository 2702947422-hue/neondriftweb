  /* =========================================================
     12.6.1 兑换码：码表在本地，一码一用
     兑换记录存 neondrift.cdk.v1，不进账号云存档，各设备各记各的。
     奖励写法：coins 游戏币 · cars 限定车 · paint / rims / tones / calipers 该类改装件全开
     ========================================================= */
  const LS_CDK = 'neondrift.cdk.v1';
  const CDK_DEFS = {
    NEON2026:  { coins: 1500, note: '开服礼包' },
    NEWDRIVER: { coins: 400, note: '新手补贴' },
    DRIFT888:  { coins: 888, note: '漂移挑战' },
    P1GTR:     { coins: 600, paint: 1, note: '迈凯伦联名' },
    CARL:      { cars: ['l'], note: 'AVENTADOR 直取' },
    CARF12:    { cars: ['f12'], note: 'F12 BERLINETTA 直取' },
    CARLSV:    { cars: ['lsv'], note: 'REVUELTO SV 直取' },
    FULLTUNE:  { paint: 1, rims: 1, tones: 1, calipers: 1, note: '改装全家桶' }
  };
  const CDK_PARTS = [
    ['paint', 'paint', PAINT_PRICE, '全部涂装'], ['rims', 'rim', RIM_PRICE, '全部轮毂'],
    ['tones', 'rimtone', RIMTONE_PRICE, '全部轮毂色'], ['calipers', 'caliper', CALIPER_PRICE, '全部卡钳']
  ];
  const cdkState = Object.assign({ used: {}, cars: {}, paint: {}, rim: {}, rimtone: {}, caliper: {} }, authParse(localStorage.getItem(LS_CDK)));
  const cdkOwn = (kind, k) => !!cdkState[kind][k];

  function cdkGrant(code) {
    const def = CDK_DEFS[code], got = [];
    if (def.coins) { earnCoins(def.coins); got.push('◆ ' + fmtCoin(def.coins)); }
    for (const m of def.cars || []) { cdkState.cars[m] = 1; got.push(CAR_LABEL[m]); }
    for (const [key, kind, price, name] of CDK_PARTS) {
      if (!def[key]) continue;
      Object.keys(price).forEach((k) => { cdkState[kind][k] = 1; });
      got.push(name);
    }
    cdkState.used[code] = Date.now();
    try { localStorage.setItem(LS_CDK, JSON.stringify(cdkState)); } catch (e) {}
    return got;
  }

  function cdkRedeem(raw) {
    const code = String(raw || '').toUpperCase().replace(/[\s\-_·]+/g, '');
    const say = (text, ok) => {
      setText($('cdkMsg'), text);
      $('cdkMsg').className = 'cdkmsg ' + (ok ? 'ok' : 'bad');
      if (!ok) Sfx.blip(240, 0.15, 0.08, 'sine', 0);
      return !!ok;
    };
    if (!code) return say('先填一个兑换码。');
    if (!CDK_DEFS[code]) return say('没有「' + code + '」这个兑换码，检查一下有没有输错。');
    if (cdkState.used[code]) return say('这个码 ' + new Date(cdkState.used[code]).toLocaleString('zh-CN', { hour12: false }) + ' 已经用过了。');
    const got = cdkGrant(code).join('、');
    // 价格签、锁标和改装面板上的价格都是画出来就不动的，兑换后重画一遍
    paintCarPrices(); refreshLamboCard(); buildSwatches(); buildRimUI(); buildCaliperUI();
    toast('兑换成功 · ' + CDK_DEFS[code].note);
    Sfx.blip(880, 0.14, 0.1, 'triangle', 0);
    Sfx.blip(1180, 0.22, 0.09, 'triangle', 0.08);
    return say('兑换成功，得到：' + got + '。', true);
  }

  function cdkBind() {
    const inp = $('cdkInput');
    const go = () => { if (cdkRedeem(inp.value)) inp.value = ''; };
    $('cdkBtn').addEventListener('click', go);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  }
