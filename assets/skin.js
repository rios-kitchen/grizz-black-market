/* ============================================================
 * 皮肤配置：游戏里显示的所有名字和贴纸图片都在这里改。
 * 改完保存，刷新主屏幕和手柄页面就生效。
 *
 * - 名字：把引号里的文字换成你想要的。
 * - 图片：把图片放进 assets/img/ 文件夹，然后在 images 里写上路径，
 *   比如 small: 'assets/img/my-fish.png'。留空 '' 就继续用内置的矢量图。
 *   透明背景的 PNG/WebP 效果最好，游戏会自动加白色描边做成贴纸效果。
 *
 * 提醒：如果把图片推到公开的 GitHub 仓库，任何人都能下载到。
 * 只想自己用的话，图片只放在本地副本里，主机直接打开本地的 host.html。
 * ============================================================ */
window.SKIN = {
  text: {
    title: '熊先生黑市',             // 游戏名
    subtitle: 'GRIZZCO BLACK MARKET · 2–6 人收鱼桌游',
    company: '熊先生商会',           // 工资单抬头
    boss: '熊先生',                 // 雇主的称呼
    currency: '分',                    // 结算单上的分数单位
  },

  // 鲑鱼名字：small/medium/big/steelhead 是四种用来收购的鱼，scrapper/maws/flyfish/eel/king 是可以讨伐的头目和鲑鱼之王
  names: {
    small: '小鲑鱼',
    medium: '鲑鱼',
    big: '大胖鱼',
    steelhead: '炸弹鱼',
    scrapper: '铁板鱼',
    eel: '蛇鱼',
    maws: '鼹鼠鱼',
    flyfish: '垫肩飞鱼',
    king: '鲑鱼之王',      // 有人到 12 分才出现
  },

  // 武器（装备卡上的图和名字）在 assets/weapons.js 里

  // 贴纸图片路径（留空 = 用内置矢量图）
  images: {
    small: 'assets/img/smallfry.png', medium: 'assets/img/chum.png', big: 'assets/img/cohock.png',
    steelhead: 'assets/img/steelhead.png', scrapper: 'assets/img/scrapper.png', maws: 'assets/img/maws.png',
    flyfish: 'assets/img/flyfish.png', king: 'assets/img/the-salmonarch.png',
    eelHead: 'assets/img/steel-eel.png',
    egg: 'assets/img/golden-egg.png',
  },
};
