import type { PaymentRequestData } from '../types/paymentRequest';
import { CollapsibleFieldGroup } from './CollapsibleFieldGroup';
import { ImageFileInput } from './ImageFileInput';

interface IssuerSectionProps {
  data: PaymentRequestData;
  onChange: (data: PaymentRequestData) => void;
}

const logoImageMaxWidth = 720;
const logoImageMaxHeight = 360;

export function IssuerSection({ data, onChange }: IssuerSectionProps) {
  function update<K extends keyof PaymentRequestData>(
    key: K,
    value: PaymentRequestData[K],
  ) {
    onChange({ ...data, [key]: value });
  }

  return (
    <section className="form-section">
      <h2>請款方資訊</h2>
      <div className="field-grid two-columns">
        <label>
          聯絡人 / 姓名
          <input
            value={data.issuerName}
            onChange={(event) => update('issuerName', event.target.value)}
          />
        </label>
        <label>
          公司名稱
          <input
            value={data.issuerCompany}
            onChange={(event) => update('issuerCompany', event.target.value)}
          />
        </label>
        <label>
          統編
          <input
            value={data.issuerTaxId}
            onChange={(event) => update('issuerTaxId', event.target.value)}
          />
        </label>
        <label>
          聯絡 Email
          <input
            type="email"
            value={data.issuerEmail}
            onChange={(event) => update('issuerEmail', event.target.value)}
          />
        </label>
        <label>
          聯絡電話
          <input
            value={data.issuerPhone}
            onChange={(event) => update('issuerPhone', event.target.value)}
          />
        </label>
        <CollapsibleFieldGroup title="LOGO、地址、網站">
          <div className="field-grid two-columns nested-field-grid">
            <div className="image-upload-card span-two">
              <ImageFileInput
                label="請款方 Logo"
                maxWidth={logoImageMaxWidth}
                maxHeight={logoImageMaxHeight}
                onImage={(dataUrl) => update('issuerLogoImage', dataUrl)}
              />
              <p className="upload-note">
                建議使用橫式或透明背景 Logo，系統會限制在預覽格內。
              </p>
              <div className="logo-upload-preview" aria-label="請款方 Logo 預覽">
                {data.issuerLogoImage ? (
                  <img src={data.issuerLogoImage} alt="請款方 Logo" />
                ) : (
                  <span>尚未上傳</span>
                )}
              </div>
              <button
                className="button quiet danger small"
                type="button"
                disabled={!data.issuerLogoImage}
                onClick={() => update('issuerLogoImage', '')}
              >
                移除 Logo
              </button>
            </div>
            <label className="span-two">
              地址
              <input
                value={data.issuerAddress}
                onChange={(event) => update('issuerAddress', event.target.value)}
              />
            </label>
            <label className="span-two">
              網站
              <input
                value={data.issuerWebsite}
                onChange={(event) => update('issuerWebsite', event.target.value)}
              />
            </label>
          </div>
        </CollapsibleFieldGroup>
      </div>
    </section>
  );
}
