
  /* ===== 逆行提示（从 main 移植） =====
     只比"车头朝向"和"当前赛道切线"：夹角超过约 110° 且在动才算逆行。
     故意不看位移方向——倒车、原地打轮掉头、蹭墙弹开都不该报错，
     真正把车开反了才会亮；回到正确方向后 0.6 秒内自动消失。 */
  const WRONG_WAY = { t: 0, on: false };
  function resetWrongWay() {
    WRONG_WAY.t = 0;
    if (WRONG_WAY.on) { WRONG_WAY.on = false; const el = $('wrongWay'); if (el) el.classList.remove('on'); }
  }
  function updateWrongWay(dt) {
    const el = $('wrongWay');
    if (!el) return;
    const racing = race.state === 'race';
    const spd = Math.abs(carState.vLong || 0);
    let dot = 1;
    if (racing && samples.length) {
      const n = samples.length;
      const i = ((carState.idx | 0) % n + n) % n;
      const s0 = samples[i];
      if (s0 && s0.t) {
        const fx = Math.sin(carState.yaw), fz = Math.cos(carState.yaw);
        dot = fx * s0.t.x + fz * s0.t.z;
      }
    }
    // 车速太低时不判：掉头动作本身会短暂反向，别在转弯里闪提示
    if (racing && spd > 5.5 && dot < -0.34) WRONG_WAY.t += dt;
    else WRONG_WAY.t = Math.max(0, WRONG_WAY.t - dt * 1.8);
    const want = WRONG_WAY.t > 0.5;
    if (want !== WRONG_WAY.on) {
      WRONG_WAY.on = want;
      el.classList.toggle('on', want);
      if (want) { try { if (Sfx && Sfx.bump) Sfx.bump(); } catch (e) {} }
    }
  }
