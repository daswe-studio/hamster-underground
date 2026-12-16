# 仓鼠地下王国 · Hamster Underground

在地底给四只仓鼠安个家。先在大厅旁标出一条通道，看谁先跑去挖土。慢慢扩建粮仓和巢穴，安排采集、种植和搬运，再试试让向日葵在地下开花。

**向日葵 × 黎明 × 织光 · Liming Lab**　[官方网站](https://liminglab.cn) · [项目仓库](https://github.com/daswe-studio/hamster-underground)

由 Google Labs Pillowfort 辅助制作，导出后完成独立网页适配。当前版本 V1.0.2。项目代码在权利人有权许可的范围内采用 [MIT](LICENSE)，图片、音乐、截图和第三方组件单列。见 [授权记录](THIRD_PARTY.md)。

## 游戏截图（Chromium 模拟手机视口）

<img src="docs/menu.jpg" width="30%" alt="向日葵与地下小屋主菜单"> <img src="docs/play.jpg" width="30%" alt="初始大厅和挖掘标记"> <img src="docs/dig.jpg" width="30%" alt="通道与仓鼠分工面板">

![桌面游戏画面](docs/desktop.jpg)

## 操作

左上角圆形小房子返回门户，右上角三横线保存并回到游戏主菜单。连续点按不会触发浏览器双击缩放。

- 点「开始新王国」进入大厅。用「挖掘」点选或划过泥土，用「取消」清除标记。先连接大厅，仓鼠才能抵达。
- 切换「查看」后单指拖动地图。双指捏合或右下角加减键缩放，准星回到大厅。电脑可按住空格拖动，按 P 暂停。
- 点仓鼠查看状态、喂食和分配工作。在挖好的空地建造房间，探索遗迹，解锁种植与装扮。
- 进度存在当前浏览器和站点，约每 15 秒、切后台、离页及返回主菜单时保存。保留上一份有效快照。清除站点数据会丢失存档。开启新王国会覆盖原有进度。

## 本地构建

使用 Node.js 22.12+ 和 npm，已在 Node 24 验证构建。首次安装需联网。

```sh
npm ci
npm run build
python3 -m http.server 8080 --directory dist
```

访问 http://localhost:8080/ 。请通过 HTTP 服务运行。根目录的 index.html 是构建模板。构建会重建 dist，勿在其中手工维护文件。部署只需复制 dist 内的文件到独立静态目录。生产环境不依赖 Node、Pillowfort 或 CDN。

## 工程结构

| 路径 | 用途 |
|---|---|
| src/main.ts、src/scenes/BurrowScene.ts | 启动、画面、镜头及手势 |
| src/world.ts、src/ecologyWorld.ts | 仓鼠行为、地图、农业和生态 |
| src/ui.ts、src/ecoPanels.ts、src/titleScene.ts | 菜单、面板与标题动画 |
| src/platform.ts、src/audio.ts | 本地存档和音频 |
| src/gameInfo.ts | 关于游戏信息 |
| assets/ | 原始运行素材和字体许可 |
| build.mjs、phaser-shim.cjs | 编译、资源转码和本地引擎接入 |
| docs/ | 浏览器截图与验收记录 |
