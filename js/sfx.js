/* 熊先生黑市 — 音效：用 Web Audio 现场合成，不用音频文件。
 * turn()：有人的回合开始（主屏幕、观战屏、别人回合时的手柄）——轻快的两声「叮咚」
 * mine()：轮到自己（手柄）——更亮、更响的三连音上行，后面再补一声高音
 * 浏览器要求用户先点过页面才能出声：第一次点击或按键时自动解锁。 */
(function (root) {
  'use strict';
  const KEY = 'grizz-sound';
  let ctx = null, muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}
  const buttons = new Map(); // 按钮元素 -> 重画函数；手柄每次重画都会换新按钮，旧的不在页面上了就丢掉
  const prune = () => { for (const el of buttons.keys()) if (!el.isConnected) buttons.delete(el); };
  const notify = () => { prune(); buttons.forEach(f => f()); };

  function ac() {
    if (!ctx) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ctx = new A(); ctx.onstatechange = notify; }
    return ctx;
  }
  function unlock() { const c = ac(); if (c && c.state === 'suspended') c.resume().then(notify, () => {}); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => root.addEventListener(ev, unlock, { capture: true, passive: true }));

  // 一个音：起音快、尾音指数衰减；type 是波形，gain 是音量
  function note(c, t, freq, dur, type, gain) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function play(seq) {
    if (muted) return;
    const c = ac(); if (!c || c.state !== 'running') return;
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
  // 声音开关按钮：点一下开/关；浏览器还没允许出声时显示「点一下开声音」
  function button(el) {
    const draw = () => {
      const locked = !muted && (!ctx || ctx.state !== 'running');
      el.innerHTML = speaker(!muted) + (locked ? '<span>点一下开声音</span>' : '');
      el.title = muted ? '声音已关，点一下打开' : locked ? '浏览器要先点一下页面才能出声' : '声音已开，点一下关掉';
      el.classList.toggle('off', muted);
      el.classList.toggle('locked', locked);
    };
    // 按下时先记住「是不是还没开声音」：整页的解锁在按下时就会生效，等到 click 时已经分不清了
    el.onpointerdown = () => { el._wasLocked = el.classList.contains('locked'); };
    el.onclick = (e) => {
      e.stopPropagation();
      const locked = el._wasLocked != null ? el._wasLocked : (!muted && (!ctx || ctx.state !== 'running'));
      el._wasLocked = null;
      if (!locked) { muted = !muted; try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (err) {} }
      unlock();
      notify();
      if (!muted) setTimeout(turn, 60); // 试听一下
    };
    prune(); buttons.set(el, draw); draw();
  }

  root.Sfx = { turn, mine, unlock, button, get muted() { return muted; } };
})(window);
