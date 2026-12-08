# 小小挖掘家 Little Digger

给学龄前儿童玩的中文挖掘机建造游戏。用方向键控制小河狸栗栗的挖掘机，挖光土堆，装车运到地基，盖出一座座建筑。

- 36 个工地，包含自然探险、小镇建设、伙伴乐园和奇境工程。
- 20 个互动彩蛋和贴纸，可以在「我的徽章」里重玩。
- 工程完工后，森林伙伴会跑出来挥手，用中文向孩子道谢。
- 支持触屏和键盘，可离线游玩。游戏进度、贴纸、徽章和音量选项保存在设备上。

## 在浏览器运行

需要 Python 3。生成游戏后，通过本地 HTTP 服务打开。

```sh
python3 game/pack.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory game/preview
```

在浏览器打开 [本地游戏](http://127.0.0.1:8000/)。

## 在 iPad 上运行

1. 在 macOS 执行 `python3 game/pack.py`，生成 iPad App 内嵌的游戏页面。
2. 用 Xcode 打开 `ipad/ForestDigger.xcodeproj`，选择 iPad 模拟器并运行 ForestDigger。
3. 安装到自己的 iPad 时，在 Signing & Capabilities 中选择自己的签名团队和唯一 Bundle Identifier。

## 家长学习设置

游戏默认纯玩。长按顶栏右侧的书本 1.2 秒，可以切换数学数感、英语工地或双语进阶。数学模式用土块表示车斗容量和卸土加法，英语模式读出建筑、材料和场景。点气泡可以重听，声音开关也控制学习语音。英文数字、材料、建筑和常用提示使用内置童声录音。动态算式和场景描述使用设备语音合成，其离线发音取决于已安装的声音。

英语和双语模式会在还有两种以上材料时派发小订单。连续两次挖到别的材料，目标土堆就会亮起金色光圈。双语订单每次收集一到三铲，挖到的每铲材料都能照常用来盖房子。

学习模式下，点彩蛋可先玩一道看图或听音小挑战，也可以直接跳过。完工后还可以点「小河狸问答」。每次重建，每个入口各可获得一次答对奖励。家长面板显示今天的数数与合并次数、首次听到的英文词、答对题数和完成订单数。展开「学习档案」可复制 JSON 备份，或粘贴备份并导入。学习记录使用独立的 `little-digger-edu-v1` 键，保留累计次数和最近 90 条每日记录。

## 离线英文童声

发行版内置 76 段 Microsoft `en-US-AnaNeural` 英文录音，语速为 `-8%`。21 个数字、6 种材料、36 座建筑和 13 条短语可组合成订单或装斗提示。游戏通过 Web Audio 解码并缓存录音。词条缺失或解码失败时，设备会合成整句。静音开关同时控制两种声音。

已有录音可直接运行 `python3 game/pack.py` 打包。需要补录时，在项目根目录使用 Node.js 和装有 `edge-tts` 的 Python 环境，并连接网络。

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install edge-tts
python3 game/record_edu_voices.py
python3 game/pack.py
```

生成脚本从教学词库读取数字、材料和建筑名，更新 `game/edu/voice-keys.json`，复用有效 MP3，重录缺失、损坏或文本有变的词条。可选的 FFmpeg 会把新录音压成 24 kHz、32 kbps 单声道，并缩短词条之间的静音。浏览器版和 iPad 版都把录音内嵌在 HTML 中。

## 测试

使用 Node.js 运行关卡路线、存档升级和学习系统检查。

```sh
node tests/layouts.mjs
node tests/save-migration.mjs
node tests/edu.mjs
```

## 公开版素材

公开版的角色为原创动物伙伴，部分建筑也采用了新的插画。配乐为本项目原创，中文语音为 Microsoft 神经语音合成。仓库的可见性为公开，项目目前未附加开源许可证。
