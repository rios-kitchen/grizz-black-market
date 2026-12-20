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
    title: '熊先生收购站',             // 游戏名
    subtitle: 'GRIZZCO FISH MARKET · 2–6 人收鱼桌游',
    company: '熊先生商会',           // 工资单抬头
    boss: '熊先生',                 // 雇主的称呼
    currency: '分',                    // 结算单上的分数单位
    special: '熊先生印章',          // 强化武器的统称前缀（具体名字见下面的 specialWeaponNames）
    mob: '鱼兵',                    // 杂兵的统称
  },

  // 鲑鱼名字：small/medium/big/steelhead 是四种用来收购的鱼，scrapper/maws/flyfish/eel/king 是可以讨伐的头目
  names: {
    small: '小鲑鱼',
    medium: '鲑鱼',
    big: '大胖鱼',
    steelhead: '炸弹鱼',   // 举炸弹的头目
    scrapper: '铁板鱼',    // 正面挡伤害的头目
    eel: '蛇鱼',         // 追人、只能打尾巴的头目
    maws: '鼹鼠鱼',          // 从地下冒出来的头目
    flyfish: '垫肩飞鱼',     // 发导弹的头目
    king: '鲑鱼之王',          // 隐藏头目
  },

  // 武器名字（想改哪个就填哪个，留空用默认名）
  // 普通武器只显示种类名（斯普拉遁官方简体中文叫法）；图片用每类一把代表武器的图
  weaponNames: {
    shooter: '射击枪', roller: '滚筒', charger: '蓄力狙击枪', slosher: '泼桶',
    splatling: '旋转枪', dualies: '机动枪', brella: '防空伞', blaster: '爆破枪',
    brush: '画笔', stringer: '猎鱼弓', splatana: '刮水刀',
  },

  // 熊先生武器（强化武器）用完整的官方名，留空 = “前缀 + 上面的种类名”
  specialWeaponNames: {
    blaster: '熊先生印章爆破枪', charger: '熊先生印章狙击枪', slosher: '熊先生印章泼桶',
    brella: '熊先生印章防空伞', dualies: '熊先生印章机动枪', splatana: '熊先生印章刮水刀',
  },

  // 贴纸图片路径（留空 = 用内置矢量图）
  images: {
    small: 'assets/img/smallfry.png', medium: 'assets/img/chum.png', big: 'assets/img/cohock.png',
    steelhead: 'assets/img/steelhead.png', scrapper: 'assets/img/scrapper.png', maws: 'assets/img/maws.png',
    flyfish: 'assets/img/flyfish.png', king: 'assets/img/the-salmonarch.png',
    eelHead: 'assets/img/steel-eel.png', eelBody: '', eelTail: '',
    egg: 'assets/img/golden-egg.png', basket: 'assets/img/egg-basket.png', rock: '', bomb: 'assets/img/splat-bomb.png',
    weapons: {
      shooter: 'assets/img/weapons/shooter.png', roller: 'assets/img/weapons/roller.png',
      charger: 'assets/img/weapons/charger.png', slosher: 'assets/img/weapons/slosher.png',
      splatling: 'assets/img/weapons/splatling.png', dualies: 'assets/img/weapons/dualies.png',
      brella: 'assets/img/weapons/brella.png', blaster: 'assets/img/weapons/blaster.png',
      brush: 'assets/img/weapons/brush.png', stringer: 'assets/img/weapons/stringer.png',
      splatana: 'assets/img/weapons/splatana.png',
    },
    // 熊先生武器的图，留空就用上面对应普通武器的图
    specialWeapons: {
      blaster: 'assets/img/weapons/grizzco-blaster.png', charger: 'assets/img/weapons/grizzco-charger.png',
      slosher: 'assets/img/weapons/grizzco-slosher.png', brella: 'assets/img/weapons/grizzco-brella.png',
      dualies: 'assets/img/weapons/grizzco-dualies.png', splatana: 'assets/img/weapons/grizzco-splatana.png',
    },
  },
};
