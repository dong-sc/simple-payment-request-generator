# 請款單製作工具 Simple Payment Request Generator

一個給自由工作者與小型工作室使用的簡易請款單製作工具。

不用登入、不需安裝、不需要後端。
打開網頁，填寫請款資訊，即可產生一份乾淨、可列印、可另存 PDF 的請款單。

這個工具的目標不是取代會計系統、發票系統或金流服務，而是把大家原本就會做、但很煩的請款文件製作流程，變成更低門檻的小工具。

## 專案特色

- 純前端工具，不需要後端、資料庫或帳號系統
- 使用填格子的方式輸入請款資料
- 即時產生正式文件風格的請款單預覽
- 支援列印與透過瀏覽器另存 PDF
- 支援複製文字版請款內容
- 可保存多份請款單，依日期列在「我的請款單」；新增時沿用最近一份的請款方資料與收款帳戶
- 「複製成新請款單」、「標記已送出」鎖定內容
- 匯出備份／匯入備份（JSON，含 Logo 與收款帳號；匯入時略過已存在的請款單）
- 使用 localStorage 自動保存（`dong-tools:payment:v2`，第一次載入會把舊版單份草稿轉成第一份請款單）
- 依系統設定自動切換深色模式；預覽紙張與列印維持白底
- 支援 TWD / USD / JPY / HKD / CNY
- 支援付款方式與銀行帳戶資訊
- UI 文案使用繁體中文

## 適合誰使用

- 自由工作者
- 小型工作室
- 接案者
- 設計師、攝影師、剪輯師
- 顧問、講師與服務型工作者
- 小型服務業者
- 需要快速製作請款單的人

## 功能列表

- 請款單標題、編號、日期、付款期限與幣別設定
- 對應報價單編號與專案名稱欄位
- 請款方資訊欄位
- 客戶資訊欄位
- 多筆請款項目新增、刪除與編輯
- 自動計算請款項目小計、折扣、稅額、本次請款金額、已收款與尚待支付金額
- 稅率可設定為 0%，並顯示未稅 / 免稅
- 付款方式、銀行資訊、付款備註與匯款後回覆方式
- 請款備註、付款條款與交付說明
- 預設文字範本快速加入
- 列印時只顯示請款單內容
- 頁尾「清除此工具的本機紀錄」：確認後清除這個瀏覽器保存的所有文件（含舊版草稿）
- 請款單日期以民國年列印（例如 115 年 12 月 2 日）

## 請款與付款資訊功能說明

本工具支援基本請款資訊、請款項目與付款資訊欄位。

付款方式可選擇銀行轉帳、現金、支票、PayPal 或其他。若選擇其他，可自行輸入付款方式。

銀行資訊包含銀行名稱、分行名稱、銀行代碼、帳號與戶名。也可填寫匯款後回覆方式，例如「匯款後請回覆末五碼，謝謝。」

本工具不串接金流、不處理線上付款，也不開立發票。它只協助你產生一份乾淨、可列印、可傳給客戶的請款文件。

## 隱私說明

本工具不需要登入，也不會將資料上傳到任何伺服器。
資料只存在這台裝置的瀏覽器（localStorage），不會上傳。
換裝置或清除瀏覽器資料前，請先用「匯出備份」留存。
按下頁尾的「清除此工具的本機紀錄」並確認後，所有請款單會從瀏覽器中移除，無法復原。

## 本機開發方式

```bash
npm install
npm run dev
```

開發伺服器啟動後，依終端機顯示的網址開啟瀏覽器即可。

## 建置

```bash
npm run build
```

## GitHub Pages 部署方式

本專案已包含 GitHub Actions workflow：`.github/workflows/deploy.yml`。

使用方式：

1. 將程式推送到 GitHub repository。
2. 到 repository 的 Settings → Pages。
3. Source 選擇 GitHub Actions。
4. push 到 `main` branch 後會自動執行 build 並部署 `dist`。

部署到 GitHub Pages 時，`vite.config.ts` 使用：

```ts
base: "/simple-payment-request-generator/"
```

若你的 repository 名稱不同，請同步調整 base 路徑。

## Vercel 部署方式

Vercel 可直接匯入此 repository 並使用預設 Vite 設定部署。

若部署到 Vercel 根路徑，`vite.config.ts` 可視情況改為：

```ts
base: "/"
```

## 授權

© 2026 Dong Lin Photo，保留所有權利。原始碼公開僅供閱覽，未經書面同意不得複製、修改、散布或商用。詳見 [LICENSE](LICENSE)。

## 支持專案

如果這個工具幫你省下一點時間，歡迎請我喝一杯珍奶，支持後續維護與更新。

- Give me a Boba：https://donglinphoto.bobaboba.me

### 社群分享與贊助資訊

網站底部已提供「分享這個工具」、「複製分享連結」與「Give me a Boba!」贊助按鈕。

分享文案與贊助連結集中放在 `src/utils/projectLinks.ts`，可依專案語氣調整。


## 靜態 HTML

`npm run build` 會把同一個 React 表單的空白預設狀態預先輸出至 HTML，讓工具標題、欄位與相關工具連結可直接讀取並穩定首屏版面。預先輸出的表單在 JavaScript 還原本機草稿前不可輸入；建置不讀取瀏覽器草稿或使用者檔案，也不需要伺服器 runtime。

## Casework 共用檔

`casework-shared.json` 列出的檔案（共用元件、儲存、樣式、設定與 workflow）是 Casework 共用檔的複本，正本在 [dong-tools-suite/shared/casework-react](https://github.com/dong-sc/dong-tools-suite/tree/main/shared/casework-react)。要改請到那裡改，再執行 `npm run casework:sync` 同步到三個工具；直接在這裡改會讓 `npm test` 失敗。這個工具自己的名稱、網址與識別色在 `src/tool.config.ts`、`src/styles/tool.css`。
