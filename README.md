# 奶蛙大暴走

**[直接玩游戏](https://jeinse.github.io/web/)**

一款在山东交通职业学院泰山校区（山东泰安）取景的非官方弹幕生存游戏。操控奶蛙从早八一路冲到期末，在倒计时结束前保住最后一颗心。

| 关卡 | 生存时间 | 过关诀窍 |
| --- | --- | --- |
| 01 中央广场 · 早八点名 | 30 秒 | 从下落的弹幕中找空隙，留意左右两侧的闹钟和书包。 |
| 02 篮球场 · 全场紧逼 | 40 秒 | 横向球阵留有通道，绕开两侧的交叉传球。 |
| 03 教学楼 · 期末风暴 | 50 秒 | 紧贴螺旋的缝隙移动，最后十秒留一招大笑清屏。 |

## 操作和计分

- 用方向键、WASD 或在画面任意位置按住拖动。按住 Shift 可以慢移。手机上可以在奶蛙旁边滑动，不会挡住角色。
- 奶蛙肚子上的白点是判定区域。障碍物只碰到身体算擦弹。每次受伤扣一颗心，之后有两秒保护时间。
- 生存每秒加 50 分。每颗弹幕擦过白点附近可加 35 分和 6% 笑气，金星加 150 分和 25% 笑气。
- 笑气蓄满后按空格或点「大笑清屏」，每消除一颗弹幕加 5 分，并获得两秒保护时间。
- 按 P、Esc 或点暂停按钮可暂停。离开窗口时自动暂停。
- 每关开始恢复三颗心，通关时每颗剩余爱心计一星、奖励 250 分。首页最高分是三关个人最高分的总和。最高分、星级和声音偏好存放在当前浏览器的本地存储中。

## 本地运行与部署

在项目根目录执行以下命令，再打开 [本地游戏](http://localhost:3000/)。

```sh
python3 -m http.server 3000
```

页面使用原生 HTML、CSS、JavaScript 和 Canvas。无需构建，无需后端。修改 `game.js` 可以调整计分、移动和关卡时长，修改 `patterns.js` 可以调整各阶段的弹幕时间表。GitHub Pages 从 `main` 分支的根目录自动部署。

## 实景与角色出处

- 山东交通职业学院泰山校区位于泰安市岱岳区天平湖路 132 号。地点可参考[鹰击长空的校园全景](https://www.720yun.com/vr/1a9j5rmOev2)。
- [中央广场与主楼航拍](https://www.douyin.com/note/7298721334316551465)用于菜单和第一关。[篮球场与教学楼航拍](https://www.douyin.com/note/7309875598955007286)用于后两关，分别叠加了黄昏和夜色的界面配色。
- 航拍照片通过百度图片的外部链接显示，没有打包到仓库中。浏览器会向图片服务发起请求，若图片服务不可用，页面仍能在底色背景下运行。
- 奶蛙使用委托方提供的图片造型，游戏使用的[同款透明底 PNG](https://github.com/Diyeego/naiwa-pet/blob/1827c36d2abdca7935858ff11d37f50ec49d13af/naiwa/naiwa1.png)取自 Diyeego 的公开仓库。
- 角色和校园照片的权利归各自权利人。未确认其可自由再分发或商用，后续转载或商用前请另行核实授权。

## 美术、图标与字体

- 三关障碍物分别为闹钟与书包、篮球与足球、课本与作业纸。图标来自 Twitter 及贡献者的 [Twemoji 14.0.2](https://github.com/twitter/twemoji/tree/v14.0.2/assets/72x72)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。原始 PNG 仅重命名，显示时缩放。
- Kenney 的 [Platformer Pack Redux](https://opengameart.org/content/platformer-pack-redux-360-assets) 提供星星和爱心，均为 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。
- [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0/icons) 图标采用 [ISC 许可](assets/icons/LICENSE)。
- [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 使用了本站文字的字体子集，采用 [SIL OFL 1.1](assets/fonts/OFL.txt)。

# 音乐与音效

以下两套素材均由 Juhani Junkala（SubspaceAudio）于 2016 年发布于 OpenGameArt，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。取自公开下载包内的原始 WAV，仅转换为 MP3 并简化文件名。

## 背景音乐

[5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action)，2016 年 4 月 17 日发布。

- `music.mp3` 来自 `Juhani Junkala [Retro Game Music Pack] Level 1.wav`。

## 游戏音效

[512 Sound Effects (8-bit style)](https://opengameart.org/content/512-sound-effects-8-bit-style)，2016 年 4 月 7 日发布。

| 文件 | 原始音效 |
| --- | --- |
| `coin.mp3` | `sfx_coin_double1.wav` |
| `hit.mp3` | `sfx_sounds_damage1.wav` |
| `start.mp3` | `sfx_sounds_fanfare2.wav` |
| `win.mp3` | `sfx_sounds_fanfare1.wav` |
| `lose.mp3` | `sfx_sounds_falling6.wav` |

大笑清屏使用 monosfera 录制的 [smiech - laugh 02.wav](https://freesound.org/people/monosfera/sounds/319346/)，来自 Freesound 的 MP3 版本，采用 CC0 许可。
