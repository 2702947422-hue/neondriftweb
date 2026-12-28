  /* =========================================================
     竞速赛：没有道具，拼走线、漂移和氮气，只比谁先到
     ---------------------------------------------------------
     和普通模式比多了对手和尾流：紧跟在前车后面会被带着加速，还能攒氮气。
     对手单人时是电脑车手，联机时是房间里的人。尾流只影响自己的车，不需要联机同步。
     ========================================================= */
  const SpeedRace = (function () {
    const NEAR = 4, FAR = 30, SIDE = 2.6;              // 前车在车头前方多远、偏多少以内算跟上（米）
    const PULL = 9, CHARGE = 8, MIN_V = 22;            // 加速度、每秒攒的氮气、起效车速
    let on = false, draft = 0, tip = false, streakAt = 0;

    function behindSomeone(c) {
      if (c.vLong < MIN_V || c.airH > 0.5) return false;
      const f = forwardOf(c.yaw), r = rightOf(c.yaw);
      for (const pid in ghosts) {
        const g = ghosts[pid].g;
        if (!g.visible) continue;
        const dx = g.position.x - c.pos.x, dz = g.position.z - c.pos.z, along = dx * f.x + dz * f.z;
        if (along > NEAR && along < FAR && Math.abs(dx * r.x + dz * r.z) < SIDE && Math.abs(g.position.y - (c.pos.y || 0)) < 3) return true;
      }
      return false;
    }

    // 在 stepCar 之后调用
    function step(dt) {
      if (!on) return;
      const c = carState;
      draft = clamp(draft + (race.state === 'race' && behindSomeone(c) ? dt / 0.5 : -dt / 0.3), 0, 1);
      if (draft > 0 && race.state === 'race') {
        c.boost = clamp(c.boost + CHARGE * draft * dt, 0, 100);
        if (c.vLong < PHYS.maxSpeed * 1.1) {
          const f = forwardOf(c.yaw);
          c.vel.x += f.x * PULL * draft * dt; c.vel.z += f.z * PULL * draft * dt;
        }
      }
      Bots.step(dt);
    }

    function frame() {
      if (!on) return;
      Bots.frame();
      const show = race.state === 'race' && draft > (tip ? 0.05 : 0.6);
      if (show !== tip) {
        tip = show;
        $('draftTip').classList.toggle('on', tip);
        if (tip) Sfx.whoosh(0.4);
      }
      const t = nowSec(), c = carState;
      if (!tip || t - streakAt < 0.04) return;
      streakAt = t;
      // 车身两侧往后掠的风线
      const f = forwardOf(c.yaw), r = rightOf(c.yaw);
      for (const s of [-1.5, 1.5]) {
        emitSpark(c.pos.x + f.x * 2.6 + r.x * s, (c.pos.y || 0) + 0.5 + Math.random() * 0.9, c.pos.z + f.z * 2.6 + r.z * s, f.x * c.vLong * 0.3, 0, f.z * c.vLong * 0.3, 0.1, 0.22, 0);
      }
    }

    return {
      get on() { return on; }, get draft() { return draft; },
      arm() {
        this.disarm();
        if (race.mode !== 'speed') return;
        on = true;
        if (!NET.room) Bots.start();
      },
      disarm() { on = tip = false; draft = 0; $('draftTip').classList.remove('on'); },
      step, frame
    };
  })();
