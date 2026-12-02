const flow = ['填寫雙方資料與期限', '列出款項與收款帳戶', '檢查、列印'];

export function Header() {
  return (
    <header className="cw-hero cw-shell">
      <p className="cw-tool">
        <img src="/identity/logo.svg" alt="" width="28" height="28" />
        <span>Payment</span>
      </p>
      <h1>請款單製作</h1>
      <p className="cw-lead">整理這次要收的款項、付款期限與匯款資訊，列印或另存 PDF 給客戶核對。</p>
      <ol className="cw-flow" aria-label="使用步驟">
        {flow.map((step, index) => (
          <li key={step}>
            <b>{String(index + 1).padStart(2, '0')}</b>
            {step}
          </li>
        ))}
      </ol>
    </header>
  );
}
