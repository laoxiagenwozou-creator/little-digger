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

游戏默认纯玩。长按顶栏右侧的书本 1.2 秒，可以切换数学数感、英语工地或双语进阶。数学模式用土块表示车斗容量和卸土加法，英语模式读出建筑、材料和场景。点气泡可以重听，声音开关也控制学习语音。学习语音使用设备的语音合成功能，离线发音取决于设备已安装的声音。

家长面板显示今天的数数与合并次数，以及首次听到的英文词。展开「学习档案」可复制 JSON 备份，或粘贴备份并导入。学习记录使用独立的 `little-digger-edu-v1` 键，保留累计次数和最近 90 条每日记录。

## 测试

使用 Node.js 运行关卡路线、存档升级和学习系统检查。

```sh
node tests/layouts.mjs
node tests/save-migration.mjs
node tests/edu.mjs
```

## 公开版素材

公开版的角色为原创动物伙伴，部分建筑也采用了新的插画。配乐为本项目原创，中文语音为 Microsoft 神经语音合成。仓库的可见性为公开，项目目前未附加开源许可证。
