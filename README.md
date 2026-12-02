# 花

一个可以独立欣赏花材、用鼠标修剪枝条并自由插花的三维网页。

<video controls width="900" src="https://raw.githubusercontent.com/lkyqiong/flower/main/docs/media/flower.mp4" poster="https://raw.githubusercontent.com/lkyqiong/flower/main/docs/media/cover.jpg"></video>

[播放或下载完整演示视频 · 4分30秒](docs/media/flower.mp4) · [三件作品与五视角展示](experiments/005-free-arrangement/outputs/collection-film-v71/)

## 下载后怎么用

### Windows 免安装版

1. 从 [Releases](https://github.com/lkyqiong/flower/releases/latest) 下载 `flower-v1.0.0-windows-x64.zip`。
2. **完整解压**到任意文件夹，双击 `启动花.cmd`（或 `start.cmd`）。
3. 浏览器会自动打开，从一只空瓶开始。保持启动窗口开启，关闭窗口即可停止本地服务。

这个包自带官方 Node.js 24.22.1 本地运行工具，无需安装 Node、Python、Blender、CUDA，也无需执行 `npm install`。只在本机 `127.0.0.1` 上提供网页服务，不需要账户或数据库。4173端口被占用时会自动选择后续可用端口。

**不要直接双击 `index.html`。** 浏览器的 `file://` 方式不能正常读取模型、材质和灯光数据；请使用启动脚本。

### 跨平台网页版 / GitHub 的 Download ZIP

下载 `flower-v1.0.0-web.zip` 或仓库源码后，安装 [Node.js 24 LTS](https://nodejs.org/)，在解压目录运行：

```sh
node server.cjs --open
```

网页和依赖已经构建好，**运行不需要 `npm install`**。Windows 以外的平台需要自行提供 Node.js；也可以使用能正确提供静态文件的 HTTP 服务器。

下载完成后，花材、材质、作品和视频均在包内，正常使用不依赖外部CDN或在线模型接口。

## 显卡和电脑配置

当前005插花版本使用 **WebGL 2、实时材质与预计算灯光/遮挡数据**。它不是早期004实验的实时多次反弹路径追踪，不要求RTX、光追单元或CUDA。

| 项目 | 要求或说明 |
| --- | --- |
| 浏览器 | 支持 WebGL 2 且能启用硬件加速的现代桌面浏览器；优先使用近期 Chrome / Edge |
| Windows免安装包 | Windows 10 / 11，64位x64；其他架构未打包 |
| 已验证显卡 | NVIDIA GeForce RTX 5060 Ti，8GB显存，Windows下的Edge / ANGLE D3D11 |
| 建议起点 | 16GB系统内存、4GB显存的独立显卡，先以1080p、少量花枝使用；**这是经验建议，不是跨设备实测的最低配置** |
| 集成显卡、手机、平板 | 尚未完成兼容性和性能验证，不承诺与桌面独显相同的体验 |

RTX 5060 Ti是测试配置，**不是运行门槛**。花材数量、花瓣和叶片细节、像素倍率及碰撞计算都会影响速度；碰撞也会消耗CPU。不能只用显卡型号判断帧率。

当前机器上，1920×1080的八枝作品在一次5秒连续旋转观察中约为60帧/秒，95%帧间隔约16.8毫秒。这只是当前设备的短时页面动画观测，不代表所有碰撞编辑操作或其他显卡的表现。完整记录见 [验证记录](docs/VALIDATION.json)。

如果卡顿，可打开[细节控制页](experiments/005-free-arrangement/details.html)，把渲染倍率设为 `1`，先减少花枝再逐渐增加。4K屏幕、大量复杂花枝和极近距离操作会增加负担。

只看演示视频不需要运行三维场景。

## 可以做什么

- 欣赏九种花：月季、郁金香、茉莉、马蹄莲、向日葵、洋甘菊、鸢尾、绣球、勿忘我。
- 使用尤加利配叶，选择不同色调与枝形；在两种花器之间选择。
- 在素材库独立旋转、放大和缩小欣赏，再将花材带入作品。
- 鼠标修剪枝条，可选择保留剪下的部分，也可整枝移除、清理枝段和撤销。
- 移动、原地旋转，调整插入方向与深度；花瓶保持刚性，枝叶具有有限的弯折与接触支撑。
- 查看三件已保存的插花作品，继续编辑，或导出当前画面。

普通入口保持简洁，细节控制放在独立页面。接触与薄瓣光照都是交互用近似；极端密集摆放或大幅编辑仍可能出现接触误差。

## 修改源码

只有需要重新打包JavaScript时才安装开发依赖：

```sh
npm ci
npm run build
npm start
```

当前发布保留运行所需的源码和已构建文件，移除了历史实验、Blender、离线烘焙工具及旧视频。这里的 `build` 重建当前运行代码，不重做离线灯光和材质烘焙。

```text
experiments/005-free-arrangement/  当前插花网页、源码、模型材质及三件作品
experiments/004-living-rose/       当前代码依赖的少量月季辅助模块
docs/media/                      演示视频和封面
server.cjs                       无第三方依赖的本机静态服务器
runtime/                         仅Windows免安装包附带的Node.js运行工具
```

视频是用当前原生三维模型及裁剪、变换功能逐帧导出的操作回放，无配音及音乐。片名“花”的字形取自米芾《蜀素帖》，经过轮廓提取和绢底清理；出处和第三方组件说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
