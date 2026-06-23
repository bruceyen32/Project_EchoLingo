# EchoLingo 背景播放使用指南

## 概述

EchoLingo 已升級為 **Progressive Web App (PWA)**，支援在手機背景執行播放，讓你在通勤、跑步時即使鎖屏也能持續收聽。

---

## 使用方式

### iOS（iPhone / iPad）

1. **打開 Safari** 並進入 https://project-echo-lingo.vercel.app
2. **點選分享按鈕** （下方中央）
3. **選擇「加入主畫面」**
4. **命名為「EchoLingo」** 並點「加入」
5. 現在你有了 PWA app。點開 app，進入播放模式
6. **按下播放** 後，**鎖屏** - 播放將在背景繼續
7. 你可以從控制中心（上方滑下）**控制播放暫停**

### Android（Chrome / Firefox）

1. **打開 Chrome 或 Firefox**，進入 https://project-echo-lingo.vercel.app
2. **點選菜單**（右上角三點）→ **「安裝應用」** 或 **「新增到主畫面」**
3. **確認安裝** - app 會出現在主畫面
4. 點開 EchoLingo app，進入播放模式
5. **按下播放** 後，**按返回鍵或鎖屏** - 播放將在背景繼續
6. 下拉通知中心可以控制播放暫停

---

## 背景播放的限制

### Web Speech API 限制
由於 EchoLingo 使用 **Web Speech API** 進行文本朗讀，部分平台與瀏覽器有以下限制：

| 平台 | 瀏覽器 | 背景播放支援 |
|------|--------|-----------|
| **iOS** | Safari | ⚠️ 部分支援（需開啟 PWA） |
| **iOS** | Chrome/Firefox | ❌ 無法背景播放（蘋果限制） |
| **Android** | Chrome | ✅ 完整支援 |
| **Android** | Firefox | ✅ 完整支援 |
| **Android** | Samsung Browser | ✅ 完整支援 |

### 其他注意事項

- **螢幕鎖定不會中止播放**：當你按下播放並鎖屏時，播放會繼續執行
- **系統控制中心**：你可以從手機的播放控制面板暫停/播放
- **記住歷史**：Service Worker 會快取 app，讓你離線也能使用（僅限於已開啟過的頁面）
- **需要網路**：Google Gemini API 與 Firebase 功能仍需網路連線

---

## 最佳實踐

1. **安裝 PWA**：先按照上述步驟將 EchoLingo 安裝到主畫面
2. **開啟 PWA**：從主畫面打開 app，而不是從瀏覽器
3. **使用系統控制**：當播放在背景時，用手機的控制中心來暫停
4. **檢查音量**：確保手機音量未靜音

---

## 故障排查

### 背景播放停止了

- **檢查系統設定**：手機的電池優化功能可能會殺掉背景程序
- **解決方案**：進入手機設定 → 電池 / 電源 → 將 EchoLingo 從省電模式白名單中新增
- **Android**：可能需要在 Settings → Apps → EchoLingo → Battery 中關閉「限制背景活動」

### 播放變得模糊或斷斷續續

- **原因**：可能是 TTS 引擎的限制
- **解決方案**：檢查手機的朗讀設定（Settings → Accessibility → Text-to-Speech）

### iOS Safari 上無法播放

- **原因**：Safari 的隱私與安全限制
- **解決方案**：確保你是用 PWA（已安裝到主畫面）而非瀏覽器標籤

---

## 未來改進

我們正計畫改為使用 **Web Audio API + 預錄音檔**，以提供：
- ✅ 完全跨平台背景播放支援
- ✅ 更自然的語音品質
- ✅ 更好的省電效率

---

## 回饋

如有問題，請在 GitHub Issues 中回報。
