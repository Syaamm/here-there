/**
 * The HTML layout for emails that carry a code (sign-up, new email address, password reset), built from the
 * email design: white card on a mint page, the LAMIS wordmark, a small icon with a label, six digit tiles,
 * the expiry line, then the company footer. Colours are the app's own (frontend/mobile/src/lib/theme.tsx).
 * Table layout and inline styles only: that is what mail apps render reliably. The wordmark and icons are
 * attached PNGs (cid:), so no remote image is needed. The plain-text part is still sent next to the HTML, so
 * mail apps that do not show HTML (and the tests) keep working.
 */
import { EMAIL_ICON_LOCK_PNG_BASE64, EMAIL_ICON_MAIL_PNG_BASE64, EMAIL_WORDMARK_PNG_BASE64 } from './email-assets';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface CodeEmail {
  /** Small capital label next to the icon, e.g. "Account verification". */
  eyebrow: string;
  icon: 'mail' | 'lock';
  /** Big line, e.g. "Verify your email". */
  heading: string;
  /** One or two sentences above the code. */
  intro: string;
  code: string;
  /** Small grey text under the code, e.g. "If you did not ask for this, you can ignore this email." */
  note: string;
  /** Hidden preview line some mail apps show next to the subject. */
  preview?: string;
}

/** What EmailService sends next to the plain text. */
export interface RichBody {
  html: string;
  attachments: { filename: string; content: Buffer; contentType: string; cid: string }[];
}

/** The company details shown in every email footer (the same as the website's contact page). */
const COMPANY = {
  legalName: 'LAMIS TECHNOLOGIES EURL (trading as LAMIS)',
  address: 'Hydra, Algiers, 16035, Algeria',
  email: 'support@getlamis.com',
  site: 'https://getlamis.com',
};

const FONT = "'Helvetica Neue',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";
const MONO = "'SF Mono',Menlo,Consolas,'Courier New',monospace";

const png = (filename: string, base64: string, cid: string) => ({ filename, content: Buffer.from(base64, 'base64'), contentType: 'image/png', cid });

export function codeEmail(m: CodeEmail): RichBody {
  const tiles = esc(m.code)
    .split('')
    .map((d) => `<td align="center" width="52" height="64" bgcolor="#FFFFFF" style="width:52px;height:64px;background:#FFFFFF;border:1px solid #D3E6DB;border-radius:10px;font-family:${MONO};font-size:30px;line-height:36px;font-weight:700;color:#102F29;">${d}</td>`)
    .join('<td width="6" style="width:6px;font-size:0;line-height:0;">&nbsp;</td>');
  const iconW = m.icon === 'mail' ? 56 : 56;
  const iconH = m.icon === 'mail' ? 42 : 49;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(m.heading)}</title>
</head>
<body style="margin:0;padding:0;background:#EBF4EE;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(m.preview ?? m.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EBF4EE;">
  <tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#FFFFFF;border-radius:20px;">
      <tr><td style="padding:36px 36px 0 36px;"><img src="cid:lamis-wordmark" width="118" height="34" alt="LAMIS" style="display:block;border:0;font-family:${FONT};font-size:26px;font-weight:700;color:#102F29;"></td></tr>
      <tr><td style="padding:28px 36px 0 36px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td valign="middle" style="padding-right:12px;"><img src="cid:lamis-icon" width="${iconW}" height="${iconH}" alt="" style="display:block;border:0;"></td>
          <td valign="middle" style="font-family:${FONT};font-size:12px;line-height:16px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#2F7D65;">${esc(m.eyebrow)}</td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:12px 36px 0 36px;font-family:${FONT};font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.3px;color:#102F29;">${esc(m.heading)}</td></tr>
      <tr><td style="padding:12px 36px 0 36px;font-family:${FONT};font-size:16px;line-height:25px;color:#5C6B66;">${esc(m.intro)}</td></tr>
      <tr><td style="padding:24px 36px 0 36px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" bgcolor="#EBF4EE" style="background:#EBF4EE;border-radius:14px;padding:22px 8px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${tiles}</tr></table>
          </td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:16px 36px 0 36px;font-family:${FONT};font-size:14px;line-height:20px;color:#5C6B66;"><span style="color:#2F7D65;font-size:16px;line-height:14px;">&bull;</span>&nbsp; Expires in 15 minutes</td></tr>
      <tr><td style="padding:24px 36px 0 36px;font-family:${FONT};font-size:14px;line-height:22px;color:#5C6B66;">${esc(m.note)}</td></tr>
      <tr><td style="padding:28px 36px 0 36px;"><div style="border-top:1px solid #E2E8E4;font-size:0;line-height:0;">&nbsp;</div></td></tr>
      <tr><td style="padding:20px 36px 0 36px;font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;color:#102F29;">Be here. Go there.</td></tr>
      <tr><td style="padding:12px 36px 36px 36px;font-family:${FONT};font-size:12px;line-height:19px;color:#7C8A84;">
        Need a hand? <a href="mailto:${COMPANY.email}" style="color:#2F7D65;text-decoration:none;">${COMPANY.email}</a><br>
        ${COMPANY.legalName}<br>${COMPANY.address}<br>
        <a href="${COMPANY.site}" style="color:#7C8A84;text-decoration:underline;">getlamis.com</a> &nbsp;&middot;&nbsp;
        <a href="${COMPANY.site}/privacy-policy" style="color:#7C8A84;text-decoration:underline;">Privacy policy</a> &nbsp;&middot;&nbsp;
        <a href="${COMPANY.site}/terms-and-conditions" style="color:#7C8A84;text-decoration:underline;">Terms</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
  return {
    html,
    attachments: [
      png('lamis.png', EMAIL_WORDMARK_PNG_BASE64, 'lamis-wordmark'),
      m.icon === 'mail' ? png('mail.png', EMAIL_ICON_MAIL_PNG_BASE64, 'lamis-icon') : png('lock.png', EMAIL_ICON_LOCK_PNG_BASE64, 'lamis-icon'),
    ],
  };
}
