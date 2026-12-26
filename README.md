# 地底邮差 —— 寄往井底的信

[![《地底邮差》标题画面](docs/img/cover.png)](https://pierrepegand-a11y.github.io/deep-courier/)

**在线玩：<https://pierrepegand-a11y.github.io/deep-courier/>**（要用键盘或手柄，没有触屏按键）

一款《洞窟物语》式的 2D 像素动作探索游戏。你是邮差知更，要把一封迟到三十年的信，送到一口大井的最底下。

6 片区域、5 场 BOSS 战、5 把可升级的武器，还有 5 封可以顺路送达的“死信”（送没送完，结局会不一样）。
画面、音乐、音效全部由代码生成，没有使用《洞窟物语》的任何素材，和原作者也没有关联。

<p>
<img src="docs/img/village.png" width="32%" alt="灯芯村">
<img src="docs/img/rival.png" width="32%" alt="阿闪拦路">
<img src="docs/img/fish.png" width="32%" alt="灯笼鲛">
</p>

## 怎么玩

| 方式 | 做法 |
|---|---|
| **网页，免安装** | 打开上面的链接。想离线玩，下载 [`docs/play.html`](docs/play.html) 这一个文件，用 Chrome / Edge / Firefox 打开就行 |
| **Windows 10 / 11（64 位）** | 先[打包](#开发)，再解压 `dist/DeepCourier-windows-x64.zip`，双击 `DeepCourier.exe` |
| **Linux（64 位）** | 先[打包](#开发)，再运行 `dist/DeepCourier-linux-x64/DeepCourier`；想从应用菜单启动，先运行一次同目录的 `add-to-menu.sh` |

Windows 第一次运行时可能弹出“Windows 已保护你的电脑”（因为程序没有付费的代码签名）：点“更多信息”→“仍要运行”。
Windows 版和 Linux 版用的是同一份游戏代码，但还没有在 Windows 真机上测试过。

## 操作

| 动作 | 键盘 | 手柄 |
|---|---|---|
| 移动 | 方向键 / WASD | 左摇杆 / 十字键 |
| 跳跃、确认 | Z / K / 空格 | A |
| 射击（按住）、快速跳过对话 | X / J | X / RT |
| 切换武器 | C / Q / E | LB / RB |
| 调查、开门、对话、存档 | ↓ | ↓ |
| 朝上 / 朝下射击 | 按住 ↑ ／ 空中按住 ↓ | 同左 |
| 从木板上跳下去 | ↓ + 跳跃 | ↓ + A |
| 背包 / 地图 | Tab / M | Y / Back |
| 暂停 | Esc / P | Start |
| 全屏 | F11 或 Alt+Enter | |

小提示

- 红色**邮筒**可以存档，并补满体力和弹药。游戏不会自动存档。
- 敌人掉的黄色**灯屑**会让**当前手上的武器**升级，最高 3 级；挨打会掉级。
- 在水里反复按跳跃可以往上游；没有气瓶时注意气量。
- 拿到“蒸汽邮包”后，在空中再按一次跳跃并按住，就能喷气上升。回头看看以前够不着的地方。
- 觉得难，开新游戏时可以选“轻松”（伤害减半）。

## 存档位置

- 桌面版：Linux 在 `~/.config/DeepCourier`，Windows 在 `%APPDATA%\DeepCourier`
- 网页版：存在浏览器里，清除浏览器数据会一起清掉。桌面版和网页版的存档互不相通。

## 开发

```bash
npm install          # 只需要一次（Node.js 22.12 或更新）
npm run build        # 生成 build/index.html
npm test             # 全部自动检查，约 20 秒（需要 Chrome，不在默认位置时用环境变量 CHROME 指定）
npm run monkey       # 随机乱按测试，专抓报错、卡墙和卡剧情
npm run package      # 生成 dist/ 里的单文件网页版、Windows 版和 Linux 版（第一次会下载 Electron）
npm run site         # 用最新代码更新 docs/ 里的在线版，推送到 main 后网页自动更新
```

- `src/engine` 引擎（输入、光照、字体、软件合成器）　`src/gfx` 程序化像素画　`src/game` 玩法　`src/data` 地图、剧情、音乐、音效
- `tools/reach.mjs` 用真实的角色物理搜索每张地图，确认所有东西都拿得到、没有死角
- `tools/story.mjs` 自动走完整条剧情线　`tools/bot.mjs` 让机器人打 BOSS，用来估计难度
- `tools/web.mjs` 检查手柄和沙盒网页　`tools/desktop-check.mjs` 检查打包好的 Linux 版（加 `--real` 会在屏幕上弹窗并测试全屏）
- `tools/mapview.mjs <地图>` 导出整张地图的预览图

## 致谢与许可

- 字体：[Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font)（TakWolf 等），SIL Open Font License 1.1，许可全文见 `assets/font/`
- 桌面外壳：[Electron](https://www.electronjs.org/)（MIT）
- 致敬：《洞窟物语》（开发室 Pixel）
