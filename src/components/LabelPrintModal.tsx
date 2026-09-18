import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { printHtml } from "tauri-plugin-printer-v2";

type SupplementOption =
  | "Aucun"
  | "Code promo"
  | "Garantie 1 an"
  | "Numéro de lot";

export default function LabelPrintModal() {
  const [reference, setReference] = useState("0-52-17-0830");
  const [designation, setDesignation] = useState(
    "NS-SILENT BLOC TRIANGLE CENTR-NISSAN QASHQAI",
  );
  const [barcode, setBarcode] = useState("0-52-17-0830");
  const [salePrice, setSalePrice] = useState("43.832");
  const [labelTitle, setLabelTitle] = useState("");
  const [copies, setCopies] = useState(1);
  const [supplement, setSupplement] = useState<SupplementOption>("Aucun");
  const [location, setLocation] = useState("");
  const [noBarcode, setNoBarcode] = useState(false);
  const [showPrice, setShowPrice] = useState(true);
  const [ticketWidth, setTicketWidth] = useState(47.5);
  const [ticketHeight, setTicketHeight] = useState(30);
  const [toast, setToast] = useState<string | null>(null);


  const barcodeRef = useRef<HTMLCanvasElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleReset = () => {
    setReference("");
    setBarcode("");
    setDesignation("");
    setLabelTitle("");
    setSalePrice("");
    setCopies(1);
    setSupplement("Aucun");
    setLocation("");
    setNoBarcode(false);
    setTicketWidth(47.5);
    setTicketHeight(30);
    showToast("Champs réinitialisés (F9)");
  };

  const handlePrint = async () => {
    if (!barcode && !noBarcode) {
      showToast("Veuillez saisir un Code à Barre");
      return;
    }

    let barcodeImgHtml = "";
    if (!noBarcode && barcodeRef.current) {
      try {
        const clean = barcode.replace(/-/g, "");
        JsBarcode(barcodeRef.current, clean || barcode, {
          format: "CODE128",
          width: 1.8,
          height: 55,
          displayValue: false,
          margin: 0,
          background: "#ffffff",
          lineColor: "#111827",
        });
        barcodeImgHtml = `<img src="${barcodeRef.current.toDataURL("image/png")}" style="width:100%;max-height:18mm;" />`;
      } catch {
        barcodeImgHtml = "";
      }
    }

    const barcodeText = barcode || "---";
    const displayText =
      labelTitle.trim() ||
      designation.substring(0, 28) ||
      "NS-SILENT BLOC TRIANGLE";

    const priceHtml =
      showPrice && salePrice
        ? `<div style="font-size:7px;font-weight:bold;margin-top:1px;">${salePrice} TND</div>`
        : "";

    const locationHtml = location
      ? `<div style="font-size:6px;font-family:monospace;color:#92400e;margin-top:1px;">${location}</div>`
      : "";

    const supplementHtml =
      supplement !== "Aucun"
        ? `<div style="font-size:6px;color:#2563eb;margin-top:1px;">${supplement}</div>`
        : "";

    const barcodeArea = noBarcode
      ? `<div style="font-size:7px;color:#9ca3af;height:15mm;display:flex;align-items:center;justify-content:center;">Sans code</div>`
      : barcodeImgHtml;

    const html = `<!DOCTYPE html>
<html><head></head><body style="margin:0;padding:0;">
      <div style="
        width:${ticketWidth}mm;
        height:${ticketHeight}mm;
        padding:2mm;
        background:#fff;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        text-align:center;
        box-sizing:border-box;
        font-family:Arial,sans-serif;
      ">
        ${barcodeArea}
        <div style="font-family:'Courier New',monospace;font-size:6px;letter-spacing:0.1em;font-weight:600;margin-top:1px;">
          ${barcodeText}
        </div>
        <div style="font-size:6px;font-weight:500;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">
          ${displayText}
        </div>
        ${priceHtml}
        ${locationHtml}
        ${supplementHtml}
      </div>
</body></html>
    `;

    try {
      await printHtml({
        html,
        printerId: "Intermec PC23d (203 dpi)",
        pageWidth: ticketWidth,
        pageHeight: ticketHeight,
        copies,
      });
      showToast(`${copies} ticket(s) envoyé(s) à l'imprimante`);
    } catch (err) {
      showToast(`Erreur: ${String(err)}`);
    }
  };

  // const handleClose = async () => {
  //   // Tauri: try to close window, fallback to reset
  //   try {
  //     const { getCurrentWindow } = await import("@tauri-apps/api/window");
  //     await getCurrentWindow().close();
  //   } catch {
  //     showToast("Fermer (Esc) - hors Tauri");
  //   }
  // };

  // Render barcode with JsBarcode whenever value changes
  useEffect(() => {
    if (noBarcode || !barcodeRef.current || !barcode) return;
    try {
      // JsBarcode expects clean string without dashes for CODE128, we keep as is but remove dashes for rendering
      const clean = barcode.replace(/-/g, "");
      JsBarcode(barcodeRef.current, clean || barcode, {
        format: "CODE128",
        width: 1.8,
        height: 55,
        displayValue: false,
        margin: 0,
        background: "#ffffff",
        lineColor: "#111827",
      });
    } catch {
      // fallback to CSS lines if invalid
    }
  }, [barcode, noBarcode]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F9") {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const previewText =
    labelTitle.trim() ||
    designation.substring(0, 28) ||
    "NS-SILENT BLOC TRIANGLE";

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-3 sm:p-6 bg-slate-950/95 antialiased font-sans text-slate-800 relative">
      {/* ERP Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none opacity-20 overflow-hidden no-print"
      >
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-blue-500 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-indigo-600 blur-3xl" />
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white text-xs px-4 py-2 rounded-lg shadow-lg border border-slate-700 animate-in fade-in">
          {toast}
        </div>
      )}

      {/* Main Modal */}
      <main className="w-full max-w-4xl bg-white rounded-xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col transition-all relative z-10 no-print">
        <div className="p-5 sm:p-6 bg-slate-50/50 space-y-5 flex-1">
          <section className="bg-white p-4 sm:p-5 rounded-lg border border-slate-200 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-8 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <label
                  htmlFor="reference"
                  className="sm:w-28 text-xs font-semibold text-slate-600 uppercase tracking-wider"
                >
                  Référence
                </label>
                <div className="relative flex-1 flex rounded-md shadow-sm">
                  <input
                    id="reference"
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Ex: 0-00-00-0000"
                    className="block w-full font-mono text-sm font-semibold rounded-l-md border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 pl-3 py-2"
                  />
                </div>
              </div>
              <div className="md:col-span-12 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 pt-1">
                <label
                  htmlFor="designation"
                  className="sm:w-28 text-xs font-semibold text-slate-600 uppercase tracking-wider"
                >
                  Désignation
                </label>
                <div className="flex-1">
                  <input
                    id="designation"
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="block w-full text-sm font-semibold rounded-md border-slate-300 bg-slate-50/75 text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 py-2 px-3 shadow-inner"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white p-4 sm:p-5 rounded-lg border border-slate-200 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label
                    htmlFor="sale-price"
                    className="sm:w-36 text-xs font-semibold text-slate-600 uppercase tracking-wide"
                  >
                    Vente TTC
                  </label>
                  <div className="relative flex-1 rounded-md shadow-sm">
                    <input
                      id="sale-price"
                      type="text"
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      className="block w-full font-mono text-sm font-medium rounded-md border-slate-300 pr-12 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 py-2 px-3 text-slate-900"
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <span className="text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                        TND
                      </span>
                    </div>
                  </div>
                  <label className="relative flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={showPrice}
                      onChange={(e) => setShowPrice(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </label>
                </div>
                <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <label
                      htmlFor="copies-count"
                      className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                    >
                      Nombre de copies :
                    </label>
                    <div className="relative flex items-center border border-slate-300 rounded-md bg-white shadow-sm w-28">
                      <input
                        id="copies-count"
                        type="number"
                        min={1}
                        max={999}
                        value={copies}
                        onChange={(e) =>
                          setCopies(
                            Math.max(
                              1,
                              Math.min(999, Number(e.target.value) || 1),
                            ),
                          )
                        }
                        className="w-full text-center border-none focus:ring-0 text-sm font-bold font-mono py-1.5 px-2"
                      />
                      <div className="flex flex-col border-l border-slate-200 pr-1">
                        <button
                          type="button"
                          onClick={() => setCopies((c) => Math.min(999, c + 1))}
                          className="px-1 text-slate-500 hover:text-slate-800 leading-none"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          onClick={() => setCopies((c) => Math.max(1, c - 1))}
                          className="px-1 text-slate-500 hover:text-slate-800 leading-none"
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <label
                      htmlFor="supplement"
                      className="text-xs font-semibold text-slate-600"
                    >
                      Supplément
                    </label>
                    <select
                      id="supplement"
                      value={supplement}
                      onChange={(e) =>
                        setSupplement(e.target.value as SupplementOption)
                      }
                      className="block rounded-md border-slate-300 text-xs font-medium focus:ring-blue-600 focus:border-blue-600 py-1.5 pl-2.5 pr-8 bg-slate-50 shadow-sm"
                    >
                      <option>Aucun</option>
                      <option>Code promo</option>
                      <option>Garantie 1 an</option>
                      <option>Numéro de lot</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between space-y-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="location"
                      className="text-xs font-semibold text-slate-600 uppercase tracking-wide flex items-center gap-1.5"
                    >
                      <span className="text-amber-500">★</span>
                      <span>Emplacement</span>
                    </label>
                    <div className="flex-1 relative">
                      <input
                        id="location"
                        type="text"
                        value={location}
                        onChange={(e) =>
                          setLocation(e.target.value.toUpperCase())
                        }
                        className="block w-full uppercase font-mono font-bold text-sm rounded-md border-amber-300/80 bg-amber-50/30 text-slate-900 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 py-1.5 px-3"
                      />
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400" />
                    </div>
                  </div>
                  <div className="flex items-center">
                    <label className="relative flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={noBarcode}
                        onChange={(e) => setNoBarcode(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Sans Code à Barre</span>
                    </label>
                  </div>
                </div>

                <div className="border border-dashed border-slate-300 rounded-lg p-3 bg-white flex flex-col items-center justify-center shadow-inner hover:border-blue-400 transition">
                  <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider mb-1.5 flex items-center gap-1">
                    <svg
                      className="w-3 h-3 text-slate-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                      <path
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                      />
                    </svg>
                    Aperçu Etiquette
                  </span>
                  <div
                    id="label-canvas"
                    className={`w-full bg-white border border-slate-900/10 p-3 rounded flex flex-col items-center shadow-sm transition h-[150px] ${noBarcode ? "opacity-30 grayscale" : ""}`}
                  >
                    {!noBarcode ? (
                      barcode ? (
                        <canvas ref={barcodeRef} className="max-w-full" />
                      ) : (
                        <div className="w-full h-14 barcode-lines rounded-sm" />
                      )
                    ) : (
                      <div className="w-full h-14 bg-slate-100 rounded-sm flex items-center justify-center text-[10px] text-slate-400">
                        Sans code
                      </div>
                    )}
                    <div className="mt-1.5 font-mono text-xs tracking-widest font-semibold text-slate-800">
                      {barcode || "—"}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium truncate max-w-[200px] mt-0.5">
                      {previewText}
                    </div>
                    {showPrice && salePrice && (
                      <div className="text-[10px] font-bold text-slate-700 mt-0.5">
                        {salePrice} TND
                      </div>
                    )}
                    {location && (
                      <div className="text-[9px] font-mono text-amber-700 bg-amber-50 px-1 rounded mt-0.5">
                        {location}
                      </div>
                    )}
                    {supplement !== "Aucun" && (
                      <div className="text-[9px] text-blue-600 mt-0.5">
                        {supplement}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="bg-slate-100 px-5 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-slate-400"
            >
              <span className="mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600 font-mono border border-slate-200">
                F9
              </span>
              <svg
                className="w-3.5 h-3.5 mr-1 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              Initialiser
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm transition focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </svg>
              Imprimer
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
