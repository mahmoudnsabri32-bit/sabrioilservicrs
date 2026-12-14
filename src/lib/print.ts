/** طباعة عنصر محدد داخل إطار مستقل حتى تعمل الطباعة من داخل المعاينة */
export function printElement(el: HTMLElement | null, title = "Sabri Oil Services") {
  if (!el) return;

  const styles = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]'),
  )
    .map((n) => n.outerHTML)
    .join("\n");

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    window.print();
    return;
  }

  const dir = document.documentElement.getAttribute("dir") || "rtl";
  const lang = document.documentElement.getAttribute("lang") || "ar";

  // ننسخ الكانفس (QR) كصور حتى لا تفقد محتواها عند النسخ
  const clone = el.cloneNode(true) as HTMLElement;
  const srcCanvases = el.querySelectorAll("canvas");
  const cloneCanvases = clone.querySelectorAll("canvas");
  cloneCanvases.forEach((c, i) => {
    const src = srcCanvases[i];
    if (!src) return;
    const img = doc.createElement("img");
    img.src = (src as HTMLCanvasElement).toDataURL("image/png");
    img.width = src.clientWidth || src.width;
    img.height = src.clientHeight || src.height;
    c.replaceWith(img);
  });

  doc.open();
  doc.write(`<!DOCTYPE html><html dir="${dir}" lang="${lang}"><head><meta charset="utf-8"><title>${title}</title>${styles}
<style>
  @page { size: 60mm 90mm; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { display: flex; align-items: flex-start; justify-content: center; }
</style>
</head><body class="print-host">${clone.outerHTML}</body></html>`);
  doc.close();

  const run = () => {
    try {
      win.focus();
      win.print();
    } finally {
      setTimeout(() => iframe.remove(), 1000);
    }
  };

  if (doc.readyState === "complete") setTimeout(run, 300);
  else iframe.onload = () => setTimeout(run, 300);
}
