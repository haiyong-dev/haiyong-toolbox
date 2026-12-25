<div align="center">

# 🧰 海拥工具箱（微信小程序）

**原生微信小程序 4 大分包架构 · 内置 57 款高频实用工具（趣味摸鱼 / 生活计算 / 开发效率 / 图片处理）**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Homepage](https://img.shields.io/badge/Home-haiyong.site-0ea5e9.svg)](https://haiyong.site/)
[![Games](https://img.shields.io/badge/Games-game.haiyong.site-6366f1.svg)](https://game.haiyong.site/)

</div>

---

## 📸 微信小程序预览

<div align="center">

<table>
  <tr>
    <td align="center"><b>首页总览</b></td>
    <td align="center"><b>照片圣诞树</b></td>
    <td align="center"><b>我的</b></td>
  </tr>
  <tr>
    <td align="center"><a href="https://raw.githubusercontent.com/haiyong-dev/haiyong-toolbox/main/docs/preview/home.jpg" target="_blank"><img src="docs/preview/home.jpg" alt="首页总览" width="230" /></a></td>
    <td align="center"><a href="https://raw.githubusercontent.com/haiyong-dev/haiyong-toolbox/main/docs/preview/photo-tree.jpg" target="_blank"><img src="docs/preview/photo-tree.jpg" alt="照片圣诞树" width="230" /></a></td>
    <td align="center"><a href="https://raw.githubusercontent.com/haiyong-dev/haiyong-toolbox/main/docs/preview/profile.jpg" target="_blank"><img src="docs/preview/profile.jpg" alt="我的" width="230" /></a></td>
  </tr>
</table>

<p>微信扫一扫，立即体验「海拥工具箱」微信小程序：</p>
<a href="https://raw.githubusercontent.com/haiyong-dev/haiyong-toolbox/main/docs/preview/qrcode.png" target="_blank"><img src="docs/preview/qrcode.png" alt="海拥工具箱微信小程序码" width="90" /></a>

</div>

---

## ✨ 项目亮点

- **零重型框架依赖**：纯原生微信小程序（WXML + WXSS + JS），开启 `lazyCodeLoading: requiredComponents` 按需注入与 **4 大分包加载**，主包极轻、启动秒开。
- **57 款高频实用工具**：覆盖日常决策、生活精算、程序员开发调试、移动端图片处理四大核心场景。
- **现代交互体验**：自定义 TabBar、主题皮肤切换、工具搜索与收藏同步、转发分享卡片封装。
- **附带内容安全校验示例**：`server/secCheck.php` 提供微信图片（`img_sec_check`）与文本（`msg_sec_check`）内容安全检测服务端示例。

---

## 📦 内置 57 款工具一览

### 🎲 趣味摸鱼（`pkg-fun` · 11 款）
今天吃什么 · 疯狂星期四文案 · 节假日倒计时 · 亲戚称呼计算器 · 幸运大转盘 · 电子木鱼 · 下班倒计时 · 随机数生成 · 掷骰子 · 世界时钟 · 照片圣诞树

### 🧮 生活计算（`pkg-calc` · 21 款）
工作性价比计算 · 退休倒计时 · 单位换算 · 日期差计算 · 年龄计算 · BMI 健康指数 · 房贷计算器 · 折扣计算 · 满减凑单 · AA 分账 · 油费计算 · 电费计算 · 水费计算 · 燃气费计算 · 时间推算 · 时长换算 · 配速与速度 · 单价对比 · 快递计费重 · 科学计算器 · 值不值得买

### 💻 开发效率（`pkg-dev` · 14 款）
字数统计 · 大小写/格式转换 · 进制转换 · 随机密码生成 · UUID 生成 · 二维码生成 · 文本去重 · JSON 格式化 · 时间戳转换 · Hash 加密 · 常用编解码 · 颜色格式转换 · 文本对比（Diff） · 正则表达式测试

### 🖼️ 图片处理（`pkg-image` · 11 款）
图片取色器 · 图片压缩 · 图片裁剪 · 图片旋转 · 图片加水印 · 九宫格切图 · 圆形头像生成 · 纯色图生成 · 图片 EXIF/信息查看 · 涂鸦手写签名 · 圣诞头像生成

---

## 🚀 本地运行与二次开发

1. 克隆本仓库：
   ```bash
   git clone https://github.com/haiyong-dev/haiyong-toolbox.git
   ```
2. 使用 **微信开发者工具** 导入项目根目录；
3. 打开 `project.config.json`，将 `appid` 中的 `YOUR_WECHAT_APPID` 替换为你自己的微信小程序 AppID（或使用测试号）；
4. 如需启用图片/文本内容安全检测，可将 `server/secCheck.php` 部署至你的 PHP 服务器，并填写真实 `AppID` 与 `AppSecret`。

---

## 🔗 更多开源项目与站点

- **🐟 [海拥摸鱼游乐场（moyu · 1.2k+ Star）](https://github.com/haiyong-dev/moyu)**：HTML5 摸鱼小游戏与 3D 网页源码合集
- **🏠 海拥主页**：[https://haiyong.site/](https://haiyong.site/)
- **🎮 海拥游戏大全**：[https://game.haiyong.site/](https://game.haiyong.site/)
- **📝 海拥博客**：[https://blog.haiyong.site/](https://blog.haiyong.site/)
- **🛠️ 海拥在线工具箱**：[https://tools.haiyong.site/](https://tools.haiyong.site/)
- **🎬 海拥 3D 放映室**：[https://3d.haiyong.site/](https://3d.haiyong.site/)
- **💻 海拥代码库**：[https://code.haiyong.site/](https://code.haiyong.site/)
- **🧭 星海导航**：[https://xhnav.com/](https://xhnav.com/)

---

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源，欢迎 Star、Fork 与二次开发！
