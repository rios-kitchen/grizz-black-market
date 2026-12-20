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
    title: '墨潮夜班',               // 游戏名
    subtitle: 'NIGHT SHIFT · 合作打工桌游',
    company: '墨潮打工社',           // 工资单抬头
    boss: '社长',                   // 雇主的称呼
    currency: '墨潮币',             // 工资单货币
    special: '社长特供',            // 强化武器的前缀，例如“社长特供爆破枪”
    mob: '鱼兵',                    // 杂兵的统称
  },

  // 敌人名字
  names: {
    small: '小鱼兵',
    medium: '中鱼兵',
    big: '大鱼兵',
    steelhead: '引信鱼',   // 举炸弹的头目
    scrapper: '盾壳鱼',    // 正面挡伤害的头目
    eel: '长链鳗',         // 追人、只能打尾巴的头目
    maws: '地鲨',          // 从地下冒出来的头目
    flyfish: '导弹鱼',     // 发导弹的头目
    king: '潮王',          // 隐藏头目
  },

  // 武器名字（想改哪个就填哪个，留空用默认名）
  weaponNames: {
    shooter: '', roller: '', charger: '', slosher: '', splatling: '', dualies: '',
    brella: '', blaster: '', brush: '', stringer: '', splatana: '',
  },

  // 贴纸图片路径（留空 = 用内置矢量图）
  images: {
    small: '', medium: '', big: '',
    steelhead: '', scrapper: '', maws: '', flyfish: '', king: '',
    eelHead: '', eelBody: '', eelTail: '',
    egg: '', basket: '', rock: '', bomb: '',
    weapons: {
      shooter: '', roller: '', charger: '', slosher: '', splatling: '', dualies: '',
      brella: '', blaster: '', brush: '', stringer: '', splatana: '',
    },
    // 强化（特供）武器的图，留空就用上面对应普通武器的图
    specialWeapons: { blaster: '', charger: '', slosher: '', brella: '', dualies: '', splatana: '' },
  },
};
