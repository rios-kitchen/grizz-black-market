---
name: 熊先生黑市
description: 打烊前的地下鱼市：深色地面上歪歪贴着的价签、招贴和小票
colors:
  bg: "#120c22"
  panel: "#221838"
  panel2: "#2f2350"
  line: "#120a1f"
  text: "#fbf7ff"
  muted: "#c2b6e3"
  edge-white: "#ffffff"
  ink: "#ff5c2b"
  lime: "#c8f53d"
  yellow: "#ffd43b"
  mag: "#ff2e63"
  cyan: "#33d6ff"
  violet: "#8b5cff"
  fish-orange: "#ff8a2b"
  row-selected: "#3d3266"
  input-well: "#0b0716"
  belt-rubber: "#2c2440"
  net-water: "#1c3a4f"
  boss-den: "#3a1530"
  receipt-paper: "#fffbea"
  receipt-ink: "#1a1426"
typography:
  display:
    fontFamily: "ZCOOL KuaiLe, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "46px"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "ZCOOL KuaiLe, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "29px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "1px"
  title:
    fontFamily: "ZCOOL KuaiLe, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "18px"
    fontWeight: 400
  body:
    fontFamily: "PingFang SC, Hiragino Sans GB, Microsoft YaHei, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
  body-small:
    fontFamily: "PingFang SC, Hiragino Sans GB, Microsoft YaHei, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "PingFang SC, Hiragino Sans GB, Microsoft YaHei, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  number:
    fontFamily: "Bungee, ZCOOL KuaiLe, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
  points:
    fontFamily: "Rubik Mono One, Bungee, sans-serif"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-1px"
rounded:
  slip: "6px"
  tag: "8px"
  sticker: "10px"
  field: "12px"
  button: "14px"
  tile: "16px"
  card: "20px"
  belt: "30px"
  pill: "999px"
spacing:
  "4": "4px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
components:
  button:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.line}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.edge-white}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-ghost:
    backgroundColor: "{colors.panel2}"
    textColor: "{colors.text}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  input:
    backgroundColor: "{colors.input-well}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "12px"
  card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "20px 20px 16px"
  sticker:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.line}"
    rounded: "{rounded.sticker}"
    padding: "2px 12px"
  tab:
    backgroundColor: "{colors.panel2}"
    textColor: "{colors.text}"
    rounded: "{rounded.button}"
    padding: "8px 2px"
    height: "44px"
  tab-on:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.line}"
  list-row:
    backgroundColor: "{colors.panel2}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
  list-row-selected:
    backgroundColor: "{colors.row-selected}"
  gear-card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.button}"
    padding: "0 8px 8px"
  receipt:
    backgroundColor: "{colors.receipt-paper}"
    textColor: "{colors.receipt-ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.slip}"
    padding: "16px 12px 12px"
---

# Design System: 熊先生黑市

## Overview

**Creative North Star: "打烊前的地下鱼市"**

夜里快收摊的地下鱼市：深紫近黑的地面上有喷漆墨点和随手涂鸦，摊位、价签、招贴和小票都是贴上去的，歪一点、边上露着白纸、用胶带粘住。传送带还在转，最后三格挂着清仓特价，转过头就被商会收走。加新东西时先问：它在这个摊子上会是什么？价签、招贴、托盘、渔网还是小票。

气质是街头、粗糙、有点可疑。粗糙来自描边、错位投影、歪斜和胶带，不来自难读：轮到谁、有几条鱼、差几条、几分，都要一眼看清。拿不准时往暗和糙的方向走，不往可爱的方向走。

它不是干净的后台界面，也不是赌场手游。

**Key Characteristics:**
- 深色粗描边、白色切边、往右下错开的硬投影，三层一套，贯穿几乎所有部件。
- 深紫底上用少数几种响亮的平涂颜色，每种颜色都有游戏里的意思。
- 部件轻微歪斜，一般在 1.5° 以内；贴纸和标题可以更歪。
- 四种字各管一件事：招牌字、正文字、计数字、分数字。
- 图标和鱼都是带白边的贴纸，不用 emoji。

## Colors

一片深紫近黑的夜色，上面贴着荧光价签的颜色。

### Primary
- **收摊橙**（`ink`）：最重要的那个动作，例如开房间、开张收鱼、捞网、收购、讨伐；也用在标题的错位投影和小标题的荧光笔划线。橙底上的白字必须加深色描边。

### Secondary
- **荧光青柠**（`lime`）：「现在可以」和「轮到你」：当前玩家的外框、买得起、标签上能做几件事、输入框聚焦。也是普通按钮、房间码和蝙蝠鱼的颜色。
- **价签黄**（`yellow`）：「选中」和「刚刚发生」：选中的卡片、当前标签页、行动提示框、键盘焦点框、贴纸小标签。也是金蛋和「商会出货」的颜色。

### Tertiary
- **清仓玫红**（`mag`）：要没了或不够：清仓特价、退回商会、还差几条、金蛋最后一回合。也是炸弹鱼的颜色。
- **冰柜青**（`cyan`）：信息类入口：「全场」按钮、观战屏链接。也是小鲑鱼的颜色。
- **大胖鱼橙**（`fish-orange`）：只表示大胖鱼，不当操作色用，和收摊橙分开。
- **喷漆紫**（`violet`）：背景墨点，以及坏结果标题的错位投影。

### Neutral
- **夜市地面**（`bg`）：整页背景，叠半调网点、喷漆墨点和 160° 深色渐变。
- **摊布紫**（`panel`）：卡片、弹窗、操作条、装备卡。
- **木箱紫**（`panel2`）：卡片里面的行、次要按钮、没选中的标签。选中的行用 `row-selected`。
- **描边黑紫**（`line`）：所有粗描边，以及亮色底上的文字。
- **切边白**（`edge-white`）：贴纸外圈的白边。
- **亮字**（`text`）和**灰紫字**（`muted`）：深色底上的正文和次要说明。
- **场地底色**：输入框 `input-well`、传送带 `belt-rubber`、渔网 `net-water`、头目 `boss-den`，各自只用在对应的地方。
- **小票纸**（`receipt-paper`）和**小票墨**（`receipt-ink`）：只用在结算小票上。小票是全场唯一的浅色大块。

### 鱼的颜色

| 鱼 | 颜色 | 值 |
|---|---|---|
| 小鲑鱼 | 冰柜青 | #33d6ff |
| 蝙蝠鱼 | 荧光青柠 | #c8f53d |
| 大胖鱼 | 大胖鱼橙 | #ff8a2b |
| 炸弹鱼 | 清仓玫红 | #ff2e63 |
| 金蛋 | 价签黄 | #ffd43b |

来源是 `js/game.js` 的 `FISH_COLOR`。玩家头像另有 12 种颜色（同一文件的 `PLAYER_COLORS`），只用来认人。

### Named Rules
**The 一鱼一色 Rule.** 同一种鱼在钱包、价钱、渔网色条、装备卡顶栏和记分板上永远是同一个颜色，不能换，也不能重新分配。

**The 颜色不单独说话 Rule.** 青柠、黄、玫红既是鱼又是状态，所以状态一定要同时有文字、图标、数字或外框，例如「差 4」「买得起」「轮到你了！」。

**The 亮底深字 Rule.** 青柠、黄、青底上用描边黑紫写字。橙底和「退回商会」的玫红底用白字时，必须加 1.5px 深色描边。「商会出货」的深字反过来加白色描边，和「退回商会」成对。

## Typography

**Display Font:** ZCOOL KuaiLe（站酷快乐体），后备 PingFang SC、Microsoft YaHei
**Body Font:** PingFang SC，后备 Hiragino Sans GB、Microsoft YaHei、system-ui
**Number Font:** Bungee，后备 ZCOOL KuaiLe
**Points Font:** Rubik Mono One，后备 Bungee

招牌字像手写的摊位招贴；正文退到后面，只负责读得清。两种数字字体把「有几个」和「值几分」分开。

### Hierarchy
- **Display**（400，46px，行高 1）：游戏名涂鸦标题，歪 -3°。首页 64px，手机加入页 38px，主屏幕顶栏 26px；结算横幅 56px。
- **Headline**（400，29px，行高 1，字距 1px）：主屏幕的「渔网」「讨伐头目」「打工仔」。手机竖屏的「打工仔」用 23px，传送带两端也是 23px。
- **Title**（400，18px）：按钮、玩家名、面板标题。列表里的装备名 16px，首页大按钮 22px。
- **Body**（400，16px）：规则和一般说明。规则列表行高 1.55。
- **Body small**（400，14px，行高 1.6）：行动记录、次要说明、小票。
- **Label**（600，12px）：最小的说明，用苹方，不用招牌字。
- **Number**（400，30px，行高 1.1）：鱼数、轮次、鱼袋。价钱 18px，格子序号 16px；房间码 84px，手机上 52px。
- **Points**（400，36px，行高 1，字距 -1px）：分数，奶白到淡紫的果冻渐变，带高光和厚底影，歪 -6°。装备卡左上角 50px，小票合计 30px，列表 26px。

### Named Rules
**The 字号阶梯 Rule.** 普通文字只用 12 · 14 · 16 · 18 · 22 · 26 · 30 · 36。大标题、房间码、装备卡分数，以及 29px 和 23px 的板块标题是已有的例外，不再增加新的。

**The 几个和几分 Rule.** 数量、序号、房间码用 Bungee；分数用 Rubik Mono One 果冻字。两者不能互换。

**The 小字换苹方 Rule.** 13px 以下不用站酷快乐体，它太小会糊。

**The 缩放后仍可读 Rule.** 主屏幕棋盘会整体缩放，棋盘小字在源码里至少 16px，平板规则里 18px；1280px 宽的屏幕上缩完不低于 12px。

短标题、按钮和提示用 `text-wrap: balance`，正文用 `text-wrap: pretty`，不让最后一行只剩一两个字。

## Layout

间距用 4 的倍数：4、8、12、16、20、24、28px。1px 和 2px 只用在贴得很紧的角标里。

- **首页**：单列居中，最宽 640px，块间距 24px。
- **手柄**：单列，最宽 560px，块间距 16px。钱包吸在顶部，操作条吸在底部，中间是四个等宽标签和列表。
- **主屏幕和观战屏**：左边棋盘、右边记分板和行动记录，占满一屏高。大屏右栏 380px，间距 20px。棋盘按 760–1100px 的设计宽度排版，再整体缩放到窗口，最多放大 1.6 倍，不用滚动。
- **棋盘**：顶栏、两排传送带，下面渔网和头目按 1 : 1.3 分。
- **大厅**：弹窗最宽 1120px，两栏等宽，左边房间码和二维码，右边玩家名单。
- **小票**：自动排列，每张至少 240px 宽，间距 20px。

| 条件 | 变化 |
|---|---|
| 横屏，宽 ≥ 1181px | 右栏 380px |
| 横屏，宽 ≤ 1180px | 右栏 290px，外边距 12px，棋盘小字 18px |
| 横屏，高 ≤ 520px（手机） | 右栏 216px，外边距 8px，去掉右栏标题和说明，鱼框不画鱼；渔网和头目排到传送带右边，设计宽度 1080–1700px，棋盘小字 22px；点画面进全屏 |
| 触屏平板横放（高 > 520px） | 宽 ≥ 1181px 时右栏 360px；顶栏固定一行、不放标题；黄色提示框缩小，贴在底边，不挡传送带 |
| 竖屏 | 棋盘在上，最多占六成高；记分板在下 |
| 竖屏，宽 ≤ 640px（手机观战） | 棋盘不缩放，按手机宽度直接排，小字 12px 起；传送带每排 4 格，渔网、头目、记分板依次往下，整页滚动，提示框固定在底部 |
| 竖屏触屏设备 | 主屏幕和平板上的观战屏盖上「请把屏幕横过来」，手机观战不盖 |
| 横屏手机上的手柄 | 盖上「请把手机竖过来」 |

主要操作、标签、面板关闭按钮和折叠标题至少 44px 高。

## Elevation & Depth

深度靠贴纸，不靠光。每个部件是一张剪下来的纸：深色描边，外面一圈白边，再往右下错开一块没有模糊的深色影子。贴得越高，白边越粗，影子越远。

### Shadow Vocabulary
- **大贴纸**（`box-shadow: 0 0 0 4px #fff, 4px 7px 0 4px rgba(6, 3, 14, .55)`）：`--edge`，用在卡片、操作条、传送带、主屏幕提示框。
- **小贴纸**（`box-shadow: 0 0 0 3px #fff, 3px 4px 0 3px rgba(6, 3, 14, .5)`）：`--edge-sm`，用在按钮、贴纸标签、渔网、头目、小票。
- **按下**（`box-shadow: 0 0 0 3px #fff, 1px 1px 0 3px rgba(6, 3, 14, .5)`）：按钮同时往右下移 2px、3px，像被按平。
- **可以 / 轮到**（`box-shadow: 0 0 0 4px #c8f53d, 3px 4px 0 4px rgba(6, 3, 14, .5)`）：白边换成青柠。
- **选中**（`box-shadow: 0 0 0 5px #ffd43b, 3px 4px 0 5px rgba(6, 3, 14, .5)`）：白边换成更粗的黄；装备卡再往上抬 6px 并摆正。

### Named Rules
**The 硬影子 Rule.** 部件的投影没有模糊。只有胶带可以有一点软影（`0 2px 3px`），图片贴纸的 1px 白色描边除外。

**The 换边不换底 Rule.** 卡片的「轮到」「买得起」「选中」靠换外圈颜色表示，不发光，不整块变色。

## Shapes

- **描边**：大部件 3px，列表行和小角标 2px，主屏幕提示框 5px。空位和锁住的东西用虚线。
- **圆角**：小票 6px，小标签 8px，贴纸 10px，输入框和列表行 12px，按钮和装备卡 14px，渔网和头目 16px，卡片 20px，传送带 30px，价钱和角标是胶囊形。
- **歪斜**：按钮 -1° 和 0.8° 交替，卡片约 ±0.7°，装备卡 -1° 和 1.2° 交替，贴纸 -4°，涂鸦标题 -3°。手柄的标签和列表行不歪，方便点准。
- **胶带**：弹窗、首页卡片、小票和提示框的左上角贴一条米黄胶带，歪 -24°；弹窗右上角再贴一条青柠胶带，歪 28°。
- **纹理**：卡片叠 10px 一格的半调网点；渔网是 45° 交叉细线；传送带是竖条。
- **头像**：鱿鱼是尖顶，章鱼是圆顶，白色外圈，填玩家颜色，中间写名字缩写。

### Named Rules
**The 歪着贴、正着点 Rule.** 展示用的东西可以歪；手机上连着排的点击目标要正。鼠标移上去或选中时摆正。

## Components

### Buttons
像贴纸一样厚，按下去会贴平。
- **普通**：青柠底深字，3px 描边，14px 圆角，内边距 12px 20px，小贴纸影子。
- **主要**：橙底白字，深色描边。一组操作里只有一个。
- **次要**：木箱紫底亮字，用于返回、关闭、加减电脑玩家等。
- **悬停**：摆正并放大到 1.03。**按下**：右下移，影子缩短。**不可用**：透明度 0.4。
- **键盘焦点**：3px 黄色外框，离边 3px。
- **安静按钮**：「结束本局」「怎么玩」是透明底、2px 灰紫边框、没有白边，不和主要动作抢。

### Chips
- **贴纸标签**：黄底深字，歪 -4°，用于「房间码」等小标题。
- **状态标签**：「买得起」青柠底深字，「差 N」玫红底白字，圆角 8px，2px 描边。
- **价钱**：鱼颜色的胶囊，左边鱼贴纸，右边 Bungee 数字；用了装备抵扣时，数字下面加白线。
- **装备抵扣**：深色胶囊白字「+N」，贴在鱼框右边或右上角。
- **可做数量**：标签右上角的青柠圆形数字，只在轮到自己且有事可做时出现，不能当成一般的提醒红点。

### Cards / Containers
- **卡片**：摊布紫底加网点，3px 描边，20px 圆角，大贴纸影子，内边距 20px 20px 16px。
- **板块标题**：招牌字，下半部划一道 75% 透明度的橙色荧光笔，歪 -1°。
- **底部面板**：手机上的「全场」「怎么玩」「分享房间」从下方盖上来，最高 88vh，只有上面两个角是 20px 圆角。

### Inputs / Fields
- **样式**：近黑底，3px 描边，外圈 3px 的 85% 白边，12px 圆角，字号 18px。
- **聚焦**：描边和外圈都变青柠。
- **房间码**：居中的大写 Bungee，30px，字距 8px。

### Navigation
- **手柄标签**：传送带、渔网、后备箱、头目，四等分，44px 高，不歪。当前页黄底深字加白边，其他是木箱紫底。
- **首页入口**：整行大链接，外形和按钮一样，按主要、普通、次要排三个。

### 装备卡
最像价签的部件。顶栏是这件装备算的那种鱼的颜色，左上是分数，右上是鱼；中间武器贴纸，下面名字和价钱。特价标签贴在右下角，歪 -8°。熊先生印章武器用暗金渐变底。买得起时外圈青柠，选中时外圈黄并抬起。

### 传送带
两排深色橡胶带，上排往右，下排往左，条纹一直慢慢动。装备卡坐在白色托盘上，清仓特价那几格换成粉色托盘。左端黄牌「商会出货」，玫红牌「退回商会」。每转一格，托盘用 0.5 秒滑到下一格。

### 钱包和列表行
钱包把五种鱼排成五个色块，大数字在下，抵扣角标在右上；轮到自己时外圈变青柠，并写「轮到你了！」。列表行左边有 6px 色条，买得起时变青柠；选中时底色变亮，加 3px 黄圈。

### 行动提示
黄色大招贴，像有人啪一下贴上来。主屏幕上叠在渔网和头目前面，不挡传送带，显示最近三条，最新的 36px，旧的 26px 并变淡，5 秒后消失。平板横放时最新的 26px，旧的 16px，贴在底边。手机上是底部单条 16px，大事用青柠底。

有人加分时，下面另起一行放「当前 N 分」标签（N 是本波分数，不写累计）：描边黑紫底、黄字、8px 圆角，分数用果冻字。行动记录里的同一个标签外面加 2px 黄圈，第 2 波起写「当前 N 分 · 累计 N 分」。

### 声音和全屏按钮
喇叭是次要按钮，44px 见方。浏览器还没允许出声时，按钮变黄、外圈慢慢扩大，宽的地方写「点我开声音」；减少动态效果时只变黄。全屏按钮只在支持网页全屏的手机上出现。

### 结算小票
浅黄纸、深色字、虚线分隔，左右交替歪一点。先列明细，再列合计，统计项放在合计下面，字色更淡。

### 动效
反馈快（按钮 0.1 秒，装备卡 0.12 秒，手机提示 0.25 秒），传送带慢（条纹 1.6 秒一轮）。系统设为「减少动态效果」时，传送带、托盘、手机行动提示、按钮、装备卡、折叠箭头和横屏提示都不做动画，内容照常出现。

## Do's and Don'ts

### Do:
- **Do** 先想新东西在鱼市里是什么（价签、招贴、托盘、渔网、小票），再决定长相。
- **Do** 用现有的 `--edge` 和 `--edge-sm`，保持「深色描边、白边、硬影子」三层齐全。
- **Do** 让鱼的颜色和 `js/game.js` 的 `FISH_COLOR` 完全一致。
- **Do** 用青柠外圈表示可以或轮到，用黄色外圈表示选中，同时配文字或图标。
- **Do** 让主屏幕经过共享画面缩小后，仍看得清轮到谁、鱼数和分数。
- **Do** 保证手机上的主要点击目标至少 44px 高，并且不歪。
- **Do** 用项目自己画的 SVG 图标，配深色描边和白边。

### Don't:
- **Don't** 做成干净的后台界面：不用细灰边框、模糊阴影、整齐一致的白卡片。
- **Don't** 做成赌场手游：不用金光、宝箱、到处弹的奖励和催人点的红点。
- **Don't** 用 emoji 当图标。
- **Don't** 为了更糙牺牲可读性：不在正文、数字和价钱上加划痕、噪点或大角度歪斜。
- **Don't** 用 Bungee 写分数，或用果冻字写数量。
- **Don't** 在 13px 以下使用站酷快乐体。
- **Don't** 把小票的浅色纸底用到别的面板上。
- **Don't** 在一组操作里放两个橙色主要按钮。
