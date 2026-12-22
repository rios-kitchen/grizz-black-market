/* 熊先生黑市 — 音效：用 Web Audio 现场合成，不用音频文件。
 * turn()：有人的回合开始（主屏幕、观战屏、别人回合时的手柄）——轻快的两声「叮咚」
 * mine()：轮到自己（手柄）——更亮、更响的三连音上行，后面再补一声高音
 * 浏览器要求用户先点过页面才能出声：第一次点击或按键时自动解锁。
 * 触屏上手指「按下」不算点过，「抬起」才算，所以 touchend、click 也要听。 */
(function (root) {
  'use strict';
  const KEY = 'grizz-sound-2'; // 换过名字：旧版第一次点喇叭会误关声音，旧的「关闭」记录作废
  let ctx = null, muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}
  const buttons = new Map(); // 按钮元素 -> 重画函数；手柄每次重画都会换新按钮，旧的不在页面上了就丢掉
  const prune = () => { for (const el of buttons.keys()) if (!el.isConnected) buttons.delete(el); };
  const notify = () => { prune(); buttons.forEach(f => f()); };

  const later = () => setTimeout(notify, 400); // 等这次点击结束再重画，不然按钮变窄会让手指点空

  function ac() {
    if (!ctx) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ctx = new A(); ctx.onstatechange = later; }
    return ctx;
  }
  const locked = () => !muted && !(ctx && ctx.state === 'running'); // 声音开着，但浏览器还没放行
  // 不是 running 就恢复：iPhone、iPad 锁屏或来电后是 interrupted，不是 suspended
  function unlock() { const c = ac(); if (c && c.state !== 'running' && c.state !== 'closed') c.resume().then(later, () => {}); }
  let lockedAtPress = false;
  root.addEventListener('pointerdown', () => { lockedAtPress = locked(); }, { capture: true, passive: true });
  ['pointerdown', 'keydown', 'pointerup', 'touchend', 'click'].forEach(ev => root.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx) unlock(); }); // 切回来时接着能响

  // 总音量：手机和平板的喇叭小，放大到 2.5 倍；压限器防止几个音叠在一起时破音
  const LOUD = root.matchMedia && matchMedia('(pointer: coarse)').matches ? 2.5 : 1;
  let bus = null;
  function out(c) {
    if (!bus) { bus = c.createGain(); bus.gain.value = LOUD; bus.connect(c.createDynamicsCompressor()).connect(c.destination); }
    return bus;
  }
  // 一个音：起音快、尾音指数衰减；type 是波形，gain 是音量
  function note(c, t, freq, dur, type, gain) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out(c));
    o.start(t); o.stop(t + dur + 0.02);
  }
  function play(seq) {
    if (muted) return;
    const c = ac(); if (!c) return;
    if (c.state !== 'running') { // 被系统打断过：先恢复，半秒内恢复了就补响，太晚就算了
      const asked = Date.now(); c.resume().then(() => { if (Date.now() - asked < 500) sound(c, seq); }, () => {}); return;
    }
    sound(c, seq);
  }
  function sound(c, seq) {
    const t0 = c.currentTime + 0.02;
    seq.forEach(([dt, f, dur, type, gain]) => note(c, t0 + dt, f, dur, type, gain));
  }
  // 别人的回合：E5 → A5，三角波，柔和
  const turn = () => play([[0, 659, 0.22, 'triangle', 0.18], [0.11, 880, 0.32, 'triangle', 0.16]]);
  // 自己的回合：C5 E5 G5 上行 + C6，方波和三角波叠在一起，更亮更响
  const mine = () => play([
    [0, 523, 0.14, 'square', 0.07], [0, 523, 0.18, 'triangle', 0.22],
    [0.09, 659, 0.14, 'square', 0.07], [0.09, 659, 0.18, 'triangle', 0.22],
    [0.18, 784, 0.14, 'square', 0.07], [0.18, 784, 0.2, 'triangle', 0.24],
    [0.3, 1047, 0.45, 'triangle', 0.26], [0.3, 1568, 0.3, 'sine', 0.06],
  ]);

  // 喇叭图标：开着画两道声波，关着画一个叉
  const speaker = (on) => `<svg class="ico" viewBox="0 0 26 22" width="22" height="19" aria-hidden="true">
    <path d="M3 8 H8 L14 3 V19 L8 14 H3 Z" fill="var(--yellow)" stroke="var(--line)" stroke-width="2" stroke-linejoin="round"/>
    ${on ? '<path d="M17.5 7.5 Q20 11 17.5 14.5 M20.5 5 Q25 11 20.5 17" fill="none" stroke="var(--line)" stroke-width="2.4" stroke-linecap="round"/>'
         : '<path d="M17.5 7.5 L24 14.5 M24 7.5 L17.5 14.5" stroke="var(--mag)" stroke-width="2.6" stroke-linecap="round"/>'}</svg>`;
  // 声音开关按钮：只有喇叭图标，鼠标停在上面会显示说明；点一下开/关
  // （浏览器要求页面先被点过才能出声，点页面任何地方都会顺带解锁）
  function button(el) {
    const draw = () => {
      const wait = locked();
      el.innerHTML = speaker(!muted) + (wait ? '<span>点我开声音</span>' : '');
      el.classList.toggle('locked', wait);
      el.title = wait ? '浏览器要先点一下才能出声' : muted ? '声音已关闭，点击开启' : '声音已打开，点击关闭';
      el.setAttribute('aria-label', el.title);
      el.classList.toggle('off', muted);
    };
    el.onclick = (e) => {
      e.stopPropagation();
      if (lockedAtPress && !muted) { lockedAtPress = false; unlock(); setTimeout(turn, 150); return; } // 这一下只是放行声音，不是要关掉
      muted = !muted; try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (err) {}
      unlock();
      notify();
      if (!muted) setTimeout(turn, 60); // 试听一下
    };
    prune(); buttons.set(el, draw); draw();
  }

  root.Sfx = { turn, mine, unlock, button, get muted() { return muted; } };
})(window);
