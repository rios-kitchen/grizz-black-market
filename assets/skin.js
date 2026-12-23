/* ============================================================
 * 皮肤配置：游戏里显示的所有名字和贴纸图片都在这里改。
 * 改完保存，刷新主屏幕和手柄页面就生效。
 *
 * - 名字：把引号里的文字换成你想要的。
 * - 图片：把图片放进 assets/img/ 文件夹，然后在 images 里写上路径，
 *   比如 bat: 'assets/img/my-fish.png'。留空 '' 就继续用内置的矢量图。
 *   透明背景的 PNG/WebP 效果最好，游戏会自动加白色描边做成贴纸效果。
 *
 * 提醒：如果把图片推到公开的 GitHub 仓库，任何人都能下载到。
 * 只想自己用的话，图片只放在本地副本里，主机直接打开本地的 host.html。
 * ============================================================ */
window.SKIN = {
  text: {
    title: '熊先生黑市',             // 游戏名
    subtitle: 'GRIZZ BLACK MARKET · 2–8 人交易桌游',
    company: '熊先生商会',           // 工资单抬头
    boss: '熊先生',                 // 雇主的称呼
    currency: '分',                    // 结算单上的分数单位
  },

  // 鲑鱼名字：small/bat/big/steelhead 是四种用来收购的鱼，后面 9 个是轮流上场的头目，最后 3 个是每波轮一只的鲑鱼之王
  names: {
    small: '小鲑鱼',
    bat: '蝙蝠鱼',
    big: '大胖鱼',
    steelhead: '炸弹鱼',
    scrapper: '铁板鱼',
    fishstick: '柱鱼',
    maws: '鼹鼠鱼',
    stinger: '高塔鱼',
    bigshot: '铁球鱼',
    flyfish: '垫肩飞鱼',
    flipper: '潜水鱼',
    eel: '蛇鱼',
    lid: '锅盖鱼',
    king: '鲑鱼之王',      // 下面三只的统称
    cohozuna: '横纲',      // 有人到 12 分才出现
    horrorboros: '辰龙',
    megalodontia: '巨颚',
  },

  // 武器（装备卡上的图和名字）在 assets/weapons.js 里

  // 贴纸图片路径（留空 = 用内置矢量图）
  images: {
    small: 'assets/img/smallfry.png', bat: 'assets/img/drizzler.png', big: 'assets/img/cohock.png',
    steelhead: 'assets/img/steelhead.png', scrapper: 'assets/img/scrapper.png', maws: 'assets/img/maws.png',
    flyfish: 'assets/img/flyfish.png',
    eelHead: 'assets/img/steel-eel.png', fishstick: 'assets/img/fish-stick.png', stinger: 'assets/img/stinger.png',
    bigshot: 'assets/img/big-shot.png', flipper: 'assets/img/flipper-flopper.png', lid: 'assets/img/slammin-lid.png',
    cohozuna: 'assets/img/cohozuna.png', horrorboros: 'assets/img/horrorboros.png', megalodontia: 'assets/img/megalodontia.png',
    egg: 'assets/img/golden-egg.png',
  },
};
