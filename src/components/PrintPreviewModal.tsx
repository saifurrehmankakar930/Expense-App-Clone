import React, { useState } from 'react';
import { X, Printer, Download, Copy, Check, Info, FileText, ExternalLink } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/format';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'receipt' | 'report';
  expense?: any;
  expenses?: any[];
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  type,
  expense,
  expenses = [],
}) => {
  const [copied, setCopied] = useState(false);
  const [printError, setPrintError] = useState(false);

  if (!isOpen) return null;

  // Aggregate stats for report
  const totalAmount = type === 'report' ? expenses.reduce((sum, exp) => sum + exp.amount, 0) : 0;
  const totalCount = type === 'report' ? expenses.length : 0;

  // Single receipt HTML generation
  const getReceiptHtml = (exp: any) => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Receipt - Transaction ${exp.id.slice(0, 8)}</title>
  <style>
    body {
      font-family: 'Courier New', Courier, monospace;
      color: #000;
      background: #fff;
      margin: 0;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .receipt-container {
      border: 2px dashed #000;
      padding: 30px;
      max-width: 420px;
      width: 100%;
      box-sizing: border-box;
      line-height: 1.6;
    }
    .header {
      text-align: center;
      margin-bottom: 25px;
    }
    .header h2 {
      margin: 0;
      font-size: 24px;
      font-weight: bold;
      letter-spacing: 2px;
    }
    .header p {
      margin: 5px 0 0 0;
      font-size: 13px;
      color: #444;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      font-size: 14px;
      border-bottom: 1px dashed #000;
      padding-bottom: 15px;
    }
    .meta-table td {
      padding: 5px 0;
    }
    .meta-table td.label {
      font-weight: bold;
    }
    .meta-table td.value {
      text-align: right;
      word-break: break-all;
    }
    .description-box {
      border-bottom: 1px dashed #000;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    .description-box h4 {
      margin: 0 0 8px 0;
      font-size: 14px;
      font-weight: bold;
    }
    .description-text {
      margin: 0;
      font-size: 14px;
      font-style: italic;
      background: #f7f7f7;
      padding: 10px;
      border-radius: 4px;
      border: 1px solid #eee;
    }
    .total-section {
      text-align: right;
      margin-top: 15px;
      margin-bottom: 25px;
    }
    .total-label {
      font-size: 13px;
      font-weight: bold;
      text-transform: uppercase;
      color: #555;
    }
    .total-amount {
      margin: 5px 0 0 0;
      font-size: 30px;
      font-weight: 900;
    }
    .footer {
      text-align: center;
      font-size: 12px;
      color: #444;
      border-top: 1px dashed #000;
      padding-top: 15px;
    }
    @media print {
      body {
        padding: 0;
        background: none;
      }
      .receipt-container {
        border: 2px dashed #000 !important;
        box-shadow: none !important;
        margin: 0 auto;
      }
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <h2>EXPENSE RECEIPT</h2>
      <p>ExpenseFlow Ledger Management</p>
    </div>
    
    <table class="meta-table">
      <tr>
        <td class="label">Transaction ID:</td>
        <td class="value">${exp.id}</td>
      </tr>
      <tr>
        <td class="label">Date:</td>
        <td class="value">${formatDate(exp.expense_date)}</td>
      </tr>
      <tr>
        <td class="label">Category:</td>
        <td class="value">${exp.category?.icon || ''} ${exp.category?.name || 'Other'}</td>
      </tr>
    </table>

    <div class="description-box">
      <h4>Description / Note:</h4>
      <p class="description-text">${exp.note || 'No description provided.'}</p>
    </div>

    <div class="total-section">
      <span class="total-label">Total Paid (PKR)</span>
      <h1 class="total-amount">Rs ${Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</h1>
    </div>

    <div class="footer">
      <p style="margin: 0;">Thank you for tracking your finances responsibly!</p>
      <p style="margin: 5px 0 0 0; font-weight: bold;">ExpenseFlow Ledger App</p>
    </div>
  </div>

  <script>
    // Automatically trigger print on page load
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  </script>
</body>
</html>
    `;
  };

  // Multiple report HTML generation
  const getReportHtml = (list: any[]) => {
    const rowsHtml = list.map((exp, idx) => `
      <tr class="item-row">
        <td>${idx + 1}</td>
        <td>${formatDate(exp.expense_date)}</td>
        <td><span class="category-icon">${exp.category?.icon || '📦'}</span> ${exp.category?.name || 'Other'}</td>
        <td class="note-cell">${exp.note || '—'}</td>
        <td class="amount-cell">Rs ${Number(exp.amount).toLocaleString()}</td>
      </tr>
    `).join('');

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Expenses Registry Report - Generated on ${new Date().toLocaleDateString()}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #111;
      background: #fff;
      margin: 0;
      padding: 40px;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #111;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header-title h1 {
      margin: 0;
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.5px;
      text-transform: uppercase;
    }
    .header-title p {
      margin: 5px 0 0 0;
      font-size: 13px;
      color: #666;
    }
    .header-aggregate {
      text-align: right;
    }
    .aggregate-label {
      margin: 0;
      font-size: 11px;
      text-transform: uppercase;
      color: #666;
      font-weight: 700;
      letter-spacing: 1px;
    }
    .aggregate-value {
      margin: 4px 0 0 0;
      font-size: 22px;
      font-weight: 800;
      font-family: monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-bottom: 35px;
    }
    th {
      background: #f4f4f5;
      border-bottom: 2px solid #111;
      text-align: left;
      padding: 12px 10px;
      font-weight: 700;
      color: #27272a;
    }
    td {
      padding: 12px 10px;
      border-bottom: 1px solid #e4e4e7;
    }
    .item-row:hover {
      background: #fafafa;
    }
    .category-icon {
      margin-right: 4px;
    }
    .note-cell {
      color: #3f3f46;
      font-style: italic;
    }
    .amount-cell {
      text-align: right;
      font-family: monospace;
      font-weight: bold;
      font-size: 14px;
    }
    .total-row {
      border-top: 2px solid #111;
      font-weight: bold;
      background: #fafafa;
    }
    .total-row td {
      padding: 15px 10px;
      border-bottom: 2px double #111;
    }
    .footer {
      text-align: center;
      margin-top: 60px;
      font-size: 12px;
      color: #71717a;
      border-top: 1px solid #e4e4e7;
      padding-top: 20px;
    }
    @media print {
      body {
        padding: 20px;
      }
      .container {
        max-width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-title">
        <h1>EXPENSES REGISTRY REPORT</h1>
        <p>Generated on ${new Date().toLocaleDateString()} • Total Records: ${list.length}</p>
      </div>
      <div class="header-aggregate">
        <p class="aggregate-label">Aggregate value</p>
        <h2 class="aggregate-value">Rs ${totalAmount.toLocaleString()}</h2>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 40px;">#</th>
          <th style="width: 110px;">Date</th>
          <th style="width: 160px;">Category</th>
          <th>Description/Notes</th>
          <th style="width: 140px; text-align: right;">Amount (PKR)</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr class="total-row">
          <td colspan="4" style="text-align: right; font-size: 13px; font-weight: bold;">TOTAL EXPENDITURE:</td>
          <td class="amount-cell" style="font-size: 15px;">Rs ${totalAmount.toLocaleString()}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <p>ExpenseFlow Financial Tracking Ledger - Verified Secure Digital Records</p>
    </div>
  </div>

  <script>
    // Automatically trigger print on page load
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  </script>
</body>
</html>
    `;
  };

  const handleDownloadHtml = () => {
    const htmlContent = type === 'receipt' ? getReceiptHtml(expense) : getReportHtml(expenses);
    const filename = type === 'receipt' 
      ? `receipt_${expense?.id?.slice(0, 8) || 'transaction'}.html` 
      : `expense_report_${new Date().toISOString().split('T')[0]}.html`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyText = () => {
    let text = '';
    if (type === 'receipt' && expense) {
      text = `
========================================
            EXPENSE RECEIPT
    ExpenseFlow Personal Ledger
========================================
Transaction ID: ${expense.id}
Date:           ${formatDate(expense.expense_date)}
Category:       ${expense.category?.icon || ''} ${expense.category?.name || 'Other'}
----------------------------------------
Description / Note:
${expense.note || 'No description provided.'}
----------------------------------------
TOTAL PAID:     Rs ${Number(expense.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
========================================
Thank you for tracking responsibly!
      `.trim();
    } else {
      const rows = expenses.map((exp, idx) => 
        `[${idx + 1}] Date: ${formatDate(exp.expense_date)} | Cat: ${exp.category?.name || 'Other'} | Note: ${exp.note || '—'} | Amt: ${formatCurrency(exp.amount)}`
      ).join('\n');
      text = `
========================================
        EXPENSE REGISTRY REPORT
========================================
Generated On:  ${new Date().toLocaleDateString()}
Total Records: ${totalCount}
Total Sum:     Rs ${totalAmount.toLocaleString()}
----------------------------------------
TRANSACTIONS LIST:
${rows}
----------------------------------------
TOTAL EXPENDITURE: Rs ${totalAmount.toLocaleString()}
========================================
      `.trim();
    }

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativePrint = () => {
    setPrintError(false);
    
    // Create print iframe wrapper helper to avoid printing the parent AI Studio
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      // Direct print fallback if iframe document not accessible
      try {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(type === 'receipt' ? getReceiptHtml(expense) : getReportHtml(expenses));
          printWindow.document.close();
        } else {
          throw new Error("Popup blocked");
        }
      } catch (e) {
        setPrintError(true);
      }
      return;
    }

    const htmlContent = type === 'receipt' ? getReceiptHtml(expense) : getReportHtml(expenses);
    doc.write(htmlContent);
    doc.close();

    // Trigger iframe printing
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error("Native iframe printing blocked:", err);
        setPrintError(true);
      } finally {
        // Remove iframe after print dialog completes
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div 
        className="relative bg-[#161616] border border-[#262626] rounded-xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-slide-in"
        id="print-preview-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#262626] bg-[#121212]">
          <h3 className="text-sm font-bold text-neutral-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10b981]"></span>
            {type === 'receipt' ? 'Receipt Print Preview' : 'Ledger Report Print Preview'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white rounded hover:bg-[#262626] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Informative Banner */}
        <div className="bg-emerald-950/20 border-b border-emerald-950/40 p-3 flex gap-2.5 items-start text-[11px] text-[#10b981] leading-relaxed">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Sandbox Iframe Note:</span> Standard browser printing is sometimes blocked inside the AI Studio preview window. 
            If clicking <span className="font-bold">Print Now</span> fails, use <span className="font-bold">Download HTML File</span> below! When you open that downloaded file, it triggers a clean, professional print dialog instantly in a new window!
          </div>
        </div>

        {/* Preview Scrollable Area */}
        <div className="p-6 bg-[#0c0c0c] overflow-y-auto flex-1 flex justify-center items-start">
          
          {/* Virtual Sheet of Paper */}
          {type === 'receipt' && expense ? (
            <div className="bg-white text-black font-mono border-2 border-dashed border-zinc-300 p-6 max-w-sm w-full rounded shadow-xl leading-relaxed text-xs">
              <div className="text-center border-b border-dashed border-zinc-400 pb-4 mb-4">
                <h4 className="text-sm font-black tracking-widest uppercase">Expense Receipt</h4>
                <p className="text-[10px] text-zinc-500 mt-1">ExpenseFlow Personal Ledger</p>
              </div>

              <div className="space-y-2 pb-4 mb-4 border-b border-dashed border-zinc-400">
                <div className="flex justify-between">
                  <span className="font-bold text-zinc-600">ID:</span>
                  <span className="text-right text-zinc-800 break-all ml-4 text-[10px]">{expense.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-zinc-600">Date:</span>
                  <span className="text-zinc-800">{formatDate(expense.expense_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold text-zinc-600">Category:</span>
                  <span className="text-zinc-800">{expense.category?.icon} {expense.category?.name}</span>
                </div>
              </div>

              <div className="pb-4 mb-4 border-b border-dashed border-zinc-400">
                <span className="font-bold text-zinc-600 block mb-1">Description:</span>
                <p className="bg-zinc-50 border border-zinc-150 p-2.5 rounded text-zinc-700 italic text-[11px]">
                  {expense.note || 'No description provided.'}
                </p>
              </div>

              <div className="text-right pt-2 pb-2">
                <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold block">Total Amount</span>
                <h1 className="text-2xl font-black text-black tracking-tight mt-0.5">
                  Rs {Number(expense.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </h1>
              </div>

              <div className="text-center pt-4 mt-4 border-t border-dashed border-zinc-400 text-[10px] text-zinc-500">
                <p>Tracked Responsibly • Secure Digital Ledger</p>
                <p className="font-bold text-zinc-700 mt-1">ExpenseFlow Web App</p>
              </div>
            </div>
          ) : type === 'report' ? (
            <div className="bg-white text-black p-6 w-full rounded shadow-xl text-xs flex flex-col gap-5">
              <div className="flex justify-between items-center border-b-2 border-black pb-4">
                <div>
                  <h4 className="text-base font-black tracking-tight uppercase">Expenses Registry Report</h4>
                  <p className="text-[10px] text-zinc-500 mt-1">Generated on {new Date().toLocaleDateString()} • {totalCount} records</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold block">Aggregate Expenditure</span>
                  <h2 className="text-lg font-black font-mono mt-0.5">Rs {totalAmount.toLocaleString()}</h2>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-300 font-bold text-zinc-700">
                      <th className="p-2 w-8">#</th>
                      <th className="p-2 w-24">Date</th>
                      <th className="p-2 w-32">Category</th>
                      <th className="p-2">Description</th>
                      <th className="p-2 text-right w-32">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-zinc-800">
                    {expenses.slice(0, 10).map((exp, idx) => (
                      <tr key={exp.id} className="hover:bg-zinc-50">
                        <td className="p-2 font-mono text-[10px] text-zinc-500">{idx + 1}</td>
                        <td className="p-2">{formatDate(exp.expense_date)}</td>
                        <td className="p-2">
                          <span className="mr-1">{exp.category?.icon}</span>
                          <span>{exp.category?.name}</span>
                        </td>
                        <td className="p-2 italic text-zinc-600 max-w-xs truncate">{exp.note || '—'}</td>
                        <td className="p-2 text-right font-mono font-bold">Rs {Number(exp.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                    {expenses.length > 10 && (
                      <tr>
                        <td colspan="5" className="p-2.5 text-center text-zinc-400 font-bold bg-zinc-50">
                          ... and {expenses.length - 10} more records in full report file ...
                        </td>
                      </tr>
                    )}
                    <tr className="border-t-2 border-black font-bold bg-zinc-100">
                      <td colspan="4" className="p-3 text-right text-zinc-700 uppercase tracking-wide text-[10px]">TOTAL VALUE:</td>
                      <td className="p-3 text-right font-mono text-sm border-b-4 border-double border-black">Rs {totalAmount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-zinc-500 text-xs">No preview data loadable.</div>
          )}

        </div>

        {/* Action Buttons in Footer */}
        <div className="p-4 border-t border-[#262626] bg-[#121212] flex flex-col sm:flex-row gap-2.5 justify-between">
          <div className="flex flex-wrap gap-2">
            {/* Download Printable HTML file */}
            <button
              onClick={handleDownloadHtml}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-[#10b981] hover:bg-emerald-400 text-neutral-950 font-bold py-2 px-3.5 rounded-lg text-xs transition-colors cursor-pointer"
              title="Download print-ready HTML page with auto-print triggering"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download HTML</span>
            </button>

            {/* Copy ASCII layout */}
            <button
              onClick={handleCopyText}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-[#262626] hover:bg-zinc-800 border border-[#262626] text-zinc-200 font-bold py-2 px-3.5 rounded-lg text-xs transition-colors cursor-pointer"
              title="Copy plain-text layout to clipboard"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>
          </div>

          <div className="flex gap-2">
            {/* Direct Web Print Attempt */}
            <button
              onClick={handleNativePrint}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2 px-4 rounded-lg text-xs transition-colors cursor-pointer"
              title="Attempt to trigger native browser printing window"
            >
              <Printer className="h-3.5 w-3.5 text-[#10b981]" />
              <span>Print Now</span>
            </button>

            <button
              onClick={onClose}
              className="flex-1 sm:flex-none bg-[#1c1c1c] hover:bg-[#222222] text-zinc-400 hover:text-white font-bold py-2 px-4 rounded-lg text-xs border border-[#262626] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Print error toast / notice inside modal if triggered */}
        {printError && (
          <div className="bg-rose-950/20 border-t border-rose-950/50 p-2.5 text-center text-[10px] text-rose-400 font-semibold flex items-center justify-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping"></span>
            <span>Printing blocked! Please download the HTML file instead or open the app in a new tab!</span>
          </div>
        )}

      </div>
    </div>
  );
};
