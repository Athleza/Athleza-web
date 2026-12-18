"use client";

import { useState } from "react";
import { Flag } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { REPORT_REASONS, type ReportTarget } from "@/lib/safety/validation";
import { APP_NAME } from "@/lib/site-config";

export function ReportDialog({ targetType, targetId, label }: { targetType: ReportTarget; targetId: string; label?: string }) {
  const { details, format } = useI18n();
  const tp = details.players;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [detailsText, setDetailsText] = useState("");
  const [status, setStatus] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setStatus("");
    const response = await fetch("/api/safety/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetType, targetId, reason, details: detailsText }),
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) return setStatus(result.error ?? "Report could not be submitted.");
    setSubmitted(true);
    setStatus(format(tp.reportSuccess, { appName: APP_NAME }));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Flag />
        {label ?? tp.report}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{format(tp.reportTargetTitle, { target: targetType })}</DialogTitle>
          <DialogDescription>{tp.reportDesc}</DialogDescription>
        </DialogHeader>
        <label htmlFor={`reason-${targetId}`}>{tp.reportReason}</label>
        <select
          id={`reason-${targetId}`}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-3"
        >
          <option value="">{tp.chooseReason}</option>
          {REPORT_REASONS.map((item) => (
            <option key={item} value={item}>
              {item.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <label htmlFor={`details-${targetId}`}>{tp.reportDetails}</label>
        <textarea
          id={`details-${targetId}`}
          maxLength={500}
          value={detailsText}
          onChange={(event) => setDetailsText(event.target.value)}
          className="min-h-24 rounded-xl border border-white/10 bg-slate-950 p-3"
        />
        <p className="text-xs text-muted-foreground">{detailsText.length}/500</p>
        {status && <p role="status" className="text-sm">{status}</p>}
        <Button disabled={!reason || busy || submitted} onClick={() => void submit()}>
          {busy ? tp.submittingReport : tp.submitReport}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
