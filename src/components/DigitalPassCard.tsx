import {Download, Printer, ShieldCheck, X} from 'lucide-react';
import {QRCodeCanvas} from 'qrcode.react';
import {useRef} from 'react';
import {toast} from 'sonner';
import {buildQrPayload} from '../context/GatePassContext';
import {GatePassRequest} from '../types/gatePass';
import {StatusBadge} from './StatusBadge';

interface DigitalPassCardProps {
  request: GatePassRequest;
  showActions?: boolean;
  onViewFull?: () => void;
  onClose?: () => void;
}

export function DigitalPassCard({
  request,
  showActions = true,
  onViewFull,
  onClose,
}: DigitalPassCardProps) {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const qrPayload = buildQrPayload(request);

  const handleDownloadPass = () => {
    const qrCanvas = qrWrapperRef.current?.querySelector('canvas');
    if (!qrCanvas) {
      toast.error('QR code canvas is not ready yet.');
      return;
    }

    // Compose a clean downloadable PNG Digital Gate Pass card
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 460;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // Card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);

    // Header bar
    ctx.fillStyle = '#142440';
    ctx.fillRect(0, 0, out.width, 84);

    // Yellow accent bar
    ctx.fillStyle = '#FFD21F';
    ctx.fillRect(0, 84, out.width, 6);

    // Header title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('SMART GATE PASS', 32, 42);
    ctx.fillStyle = '#FFD21F';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('OFFICIAL DIGITAL CAMPUS EXIT PASS', 32, 66);

    // Pass ID on top right
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(request.passId ?? request.id, out.width - 32, 50);
    ctx.textAlign = 'left';

    // Student details
    const leftX = 32;
    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('STUDENT NAME', leftX, 128);
    ctx.fillStyle = '#142440';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(request.studentName, leftX, 152);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('ROLL NUMBER & YEAR', leftX, 188);
    ctx.fillStyle = '#263247';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(`${request.rollNumber} · ${request.yearOfStudy}`, leftX, 210);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('DEPARTMENT', leftX, 246);
    ctx.fillStyle = '#263247';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(request.department, leftX, 268);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('REASON FOR LEAVING', leftX, 304);
    ctx.fillStyle = '#263247';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(request.reasonDisplay.slice(0, 44), leftX, 326);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('APPROVED DEPARTURE', leftX, 362);
    ctx.fillStyle = '#142440';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`${request.dateOfLeaving} at ${request.departureTime}`, leftX, 384);

    // Approved by footer
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(0, 410, out.width, 50);
    ctx.fillStyle = '#263247';
    ctx.font = '600 12px sans-serif';
    ctx.fillText(
      `Approved by ${request.reviewedByName ?? 'Faculty Advisor'} · Status: ${request.status}`,
      32,
      440,
    );

    // Draw QR code on right side
    ctx.drawImage(qrCanvas, 504, 130, 176, 176);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(request.passId ?? '', 592, 328);
    ctx.textAlign = 'left';

    const link = document.createElement('a');
    link.download = `${request.passId ?? request.id}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    toast.success(`Downloaded digital pass ${request.passId ?? request.id}.png`);
  };

  const handlePrintPass = () => {
    window.print();
  };

  return (
    <div
      id="printable-gate-pass"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Navy Brand Header */}
      <div className="bg-[#142440] px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD21F] text-[#142440]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold tracking-tight">Smart Gate Pass</p>
              <p className="text-[11px] text-slate-300">Digital Campus Exit Authorization</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FFD21F]">
              Gate Pass ID
            </p>
            <p className="font-mono text-sm font-bold text-white tabular-nums">
              {request.passId ?? 'Pending'}
            </p>
          </div>
        </div>
      </div>

      {/* Yellow Accent Strip */}
      <div className="h-1.5 w-full bg-[#FFD21F]" />

      {/* Pass Body */}
      <div className="p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Student Name
                </p>
                <p className="font-display text-xl font-bold text-[#142440]">
                  {request.studentName}
                </p>
              </div>
              <StatusBadge status={request.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Roll Number
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#142440] tabular-nums">
                  {request.rollNumber}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Year of Study
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#263247]">{request.yearOfStudy}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Department
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#263247]">{request.department}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Reason for Leaving
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#263247]">{request.reasonDisplay}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Approved Date
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#142440] tabular-nums">
                  {request.dateOfLeaving}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Departure Time
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#142440] tabular-nums">
                  {request.departureTime}
                </p>
              </div>
            </div>
          </div>

          {/* QR Code Box (No PII inside QR payload) */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#F3F4F6] p-4 sm:w-44 shrink-0">
            <div ref={qrWrapperRef} className="rounded-lg bg-white p-2.5 shadow-xs">
              <QRCodeCanvas
                value={qrPayload || request.id}
                size={132}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#142440"
              />
            </div>
            <p className="mt-2.5 font-mono text-[11px] font-semibold text-[#142440] tabular-nums">
              {request.passId}
            </p>
            <p className="mt-0.5 text-center text-[10px] text-slate-500">
              Scan at campus gate
            </p>
          </div>
        </div>

        {/* Faculty Approval Metadata */}
        <div className="mt-5 rounded-lg border border-slate-200 bg-[#F3F4F6]/70 px-4 py-3 text-xs text-[#263247]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Approved by:</strong> {request.reviewedByName ?? 'Faculty Advisor'}
              {request.reviewedByDesignation ? ` (${request.reviewedByDesignation})` : ''}
            </span>
            {request.reviewedAt && (
              <span className="font-mono text-slate-500 tabular-nums">
                {new Date(request.reviewedAt).toLocaleString([], {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            )}
          </div>
          {request.exitedAt && (
            <p className="mt-1.5 text-sky-800">
              <strong>Campus Exit Recorded:</strong>{' '}
              {new Date(request.exitedAt).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}{' '}
              · Verified by {request.verifiedBySecurityName}
            </p>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <div className="no-print mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            {onViewFull && (
              <button
                type="button"
                onClick={onViewFull}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#142440] transition-colors hover:bg-slate-50 cursor-pointer"
              >
                View Pass
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPass}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#142440] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2D4A] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#FFD21F]" />
              Download Pass
            </button>
            <button
              type="button"
              onClick={handlePrintPass}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD21F] px-4 py-2 text-xs font-bold text-[#142440] transition-colors hover:bg-[#f2c40d] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Pass
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#142440] transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
