/**
 * 這個工具自己的設定。共用元件（品牌列、系列列、頁尾計數、分享）都從這裡讀，
 * 所以共用檔案在三個工具裡可以保持一模一樣。
 * 識別色在 src/styles/tool.css。
 */
export const toolConfig = {
  /** 與 Dong Tools 總站 src/data/tools.ts 的 id 相同 */
  id: 'payment',
  /** 頁首標題 */
  title: '請款單製作',
  /** 隱私說明「詳情」裡這個工具自己的條目；共通的條目在 PrivacyNote.tsx */
  privacy: [
    '請款單用於通知與核對款項，不是統一發票，也不提供線上收款。',
    '每份請款單都會自動保存在這個瀏覽器，列在「我的請款單」；只有這台裝置、這個瀏覽器讀得到。收款帳號與戶名也會保存在瀏覽器。',
    '上傳的 Logo 會先縮小，再和請款內容一起保存在瀏覽器，不會傳到任何伺服器。',
    '「匯出備份」會下載一個 .json 檔，包含所有請款單、Logo 與收款帳號；換電腦時用「匯入備份」接回來。備份檔含帳號，請放在安全的位置。',
  ],
  /** 品牌列顯示的英文工具名 */
  name: 'Payment',
  url: 'https://payment.donglinphoto.com/',
  shareTitle: '請款單製作工具｜Dong Tools',
  shareText:
    '不用登入、不需安裝，打開就能快速產生可列印、可另存 PDF 的請款單。推薦給自由工作者與小型工作室。',
  /** Abacus 計數 namespace，與 tools.ts 的 counterNamespace 相同 */
  counterNamespace: 'donglinphoto-payment',
  counterText: (count: string) => `已陪 ${count} 個人開口要過錢`,
};
