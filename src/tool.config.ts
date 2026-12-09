/**
 * 這個工具自己的設定。共用元件（品牌列、系列列、頁尾計數、分享）都從這裡讀，
 * 所以共用檔案在三個工具裡可以保持一模一樣。
 * 識別色在 src/styles/tool.css。
 */
export const toolConfig = {
  /** 與 Dong Tools 總站 src/data/tools.ts 的 id 相同 */
  id: 'payment',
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
