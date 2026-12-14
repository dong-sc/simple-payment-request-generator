import { ToolGuideFrame } from './ToolGuideFrame';

// 使用說明與常見問題。放在 React 裡，讓頁尾能排在最後；建置時會一起預先輸出成靜態 HTML。
export function ToolGuide() {
  return (
    <ToolGuideFrame label="請款單製作使用說明">
      <h2>請款單製作可以做什麼？</h2>
      <p>整理本次要收的款項與匯款資訊，產生可給客戶核對的請款單。</p>
      <h2>三步使用方法</h2>
      <ol>
        <li>
          按「新增請款單」，填寫請款方、客戶、請款日期與期限。請款方資料與收款帳戶之後新增時會自動沿用。
        </li>
        <li>加入款項與金額，補齊收款方式、帳戶及備註。</li>
        <li>
          檢查請款預覽，列印／另存 PDF，或複製文字版、匯出 Excel 資料表。送出後按「標記已送出」，內容就會鎖定。
        </li>
      </ol>
      <h2>常見問題</h2>
      <details>
        <summary>請款單是發票嗎？</summary>
        <p>這份文件用於通知與核對請款，不會開立統一發票，也不提供線上收款。</p>
      </details>
      <details>
        <summary>可以保存好幾份請款單嗎？</summary>
        <p>
          可以。每份請款單都列在「我的請款單」，依日期新到舊排列，點一下就能切換。「複製成新請款單」會整份複製，日期改為今天、編號清空；「新增請款單」只沿用最近一份的請款方資料與收款帳戶。
        </p>
      </details>
      <details>
        <summary>怎麼備份，或換一台電腦繼續用？</summary>
        <p>
          按「匯出備份」下載 .json 檔，到另一台電腦或瀏覽器按「匯入備份」。已經存在的請款單會略過，不會被覆蓋。備份檔含收款帳號，請放在安全的位置；清除瀏覽器資料前請先匯出備份。
        </p>
      </details>
      <details>
        <summary>「標記已送出」有什麼用？</summary>
        <p>
          標記後表單會鎖定，避免改到已經給客戶的金額與帳戶，仍然可以列印。之後要修改，按「恢復編輯」即可。
        </p>
      </details>
      <details>
        <summary>工具會代我寄給客戶嗎？</summary>
        <p>不會。請先檢查內容，再自行將輸出的文件或文字交給客戶。</p>
      </details>
      <details>
        <summary>日期為什麼是民國年？</summary>
        <p>請款單上的日期統一用民國年，例如「115 年 12 月 2 日」，和台灣常見的領據、勞報單一致。</p>
      </details>
      <details>
        <summary>這個工具是誰做的？要付費嗎？</summary>
        <p>
          由 Dong Lin Photo（楊東霖攝影）製作，免費使用，不需註冊。平常主要拍活動、舞台與記者會，接案的報價、請款這些事重複久了，就寫成工具分享出來。需要活動攝影時，可以到{' '}
          <a href="https://donglinphoto.com" target="_blank" rel="noopener">
            donglinphoto.com
            <span className="sr-only">（另開新分頁）</span>
          </a>{' '}
          看作品與預約。
        </p>
      </details>
      <p>
        <a href="https://tools.donglinphoto.com/" target="_blank" rel="noopener">
          查看 Dong Tools 的照片排版、報價與文件工具
          <span className="sr-only">（另開新分頁）</span>
        </a>
      </p>
    </ToolGuideFrame>
  );
}
