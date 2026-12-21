export function renderEmailShell(input: {
  title: string;
  previewText: string;
  bodyHtml: string;
  footerNote?: string;
}): string {
  const footer =
    input.footerNote ??
    'RemoteHaya is a talent-discovery marketplace, not the legal employer or payroll agent.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(input.title)}</title>
  </head>
  <body style="margin:0;padding:24px;background:#F5F7FA;font-family:Inter,system-ui,-apple-system,sans-serif;color:#17345C;">
    <span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(input.previewText)}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #D9E1EC;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#1456B8;padding:18px 24px;color:#FFFFFF;font-size:18px;font-weight:700;">
          RemoteHaya
        </td>
      </tr>
      <tr>
        <td style="padding:24px;font-size:15px;line-height:1.55;color:#17345C;">
          <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#17345C;">${escapeHtml(input.title)}</h1>
          ${input.bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 24px;background:#F5F7FA;border-top:1px solid #D9E1EC;font-size:12px;line-height:1.5;color:#5D6F87;">
          ${escapeHtml(footer)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
