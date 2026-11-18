"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { adminApi } from "@/lib/api/admin";

type Interval = "auto" | "day" | "week" | "month";

function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateInput(date);
}

const PRESETS = [
  { label: "Last 7 days", from: () => daysAgo(6) },
  { label: "Last 30 days", from: () => daysAgo(29) },
  { label: "Last 3 months", from: () => daysAgo(89) },
  { label: "This year", from: () => `${new Date().getFullYear()}-01-01` },
];

async function readErrorMessage(error: unknown): Promise<string> {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const body = JSON.parse(await error.response.data.text());
      if (typeof body?.error === "string") return body.error;
    } catch {
      // Not JSON; fall through to the generic message.
    }
  }
  return "Please try again.";
}

export function RegistrationReportDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<"all" | "range">("all");
  const [from, setFrom] = useState(() => daysAgo(29));
  const [to, setTo] = useState(() => toDateInput(new Date()));
  const [groupBy, setGroupBy] = useState<Interval>("auto");
  const [includeList, setIncludeList] = useState(true);
  const [exporting, setExporting] = useState(false);

  const today = toDateInput(new Date());
  const rangeError =
    scope === "range" && (!from || !to)
      ? "Choose both a start and an end date."
      : scope === "range" && from > to
        ? "The start date must be on or before the end date."
        : null;

  const handleExport = async () => {
    if (rangeError) return;
    setExporting(true);
    try {
      const blob = await adminApi.exportRegistrationReport({
        from: scope === "range" ? from : undefined,
        to: scope === "range" ? to : undefined,
        interval: groupBy,
        includeList,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        scope === "range"
          ? `registrations-${from}-to-${to}.pdf`
          : `registrations-all-time-${today}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Registration report downloaded" });
      setOpen(false);
    } catch (error) {
      toast({
        title: "Export failed",
        description: await readErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="rounded-xl border-gray-200 bg-white shadow-sm"
      >
        <Download className="h-4 w-4 mr-2" />
        Export
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-xl border-gray-200 bg-white shadow-sm max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Export registration report</DialogTitle>
            <DialogDescription>
              A PDF covering new accounts and course enrollments, with totals and a breakdown over time.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 py-2">
            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-wide">Period</Label>
              <RadioGroup
                value={scope}
                onValueChange={(v) => setScope(v as "all" | "range")}
                className="gap-2"
              >
                <Label className="flex items-center gap-2 font-normal cursor-pointer">
                  <RadioGroupItem value="all" />
                  Everything (all time)
                </Label>
                <Label className="flex items-center gap-2 font-normal cursor-pointer">
                  <RadioGroupItem value="range" />
                  A date range
                </Label>
              </RadioGroup>

              {scope === "range" && (
                <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((preset) => (
                      <Button
                        key={preset.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg border-gray-200 bg-white text-xs"
                        onClick={() => {
                          setFrom(preset.from());
                          setTo(today);
                        }}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="report-from" className="text-xs text-muted-foreground">From</Label>
                      <Input
                        id="report-from"
                        type="date"
                        value={from}
                        max={today}
                        onChange={(e) => setFrom(e.target.value)}
                        className="rounded-xl border-gray-200 bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="report-to" className="text-xs text-muted-foreground">To</Label>
                      <Input
                        id="report-to"
                        type="date"
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        className="rounded-xl border-gray-200 bg-white"
                      />
                    </div>
                  </div>
                  {rangeError && <p className="text-xs text-red-600">{rangeError}</p>}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Group statistics by</Label>
              <Select value={groupBy} onValueChange={(v) => setGroupBy(v as Interval)}>
                <SelectTrigger className="rounded-xl border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="auto">Automatic (based on the period)</SelectItem>
                  <SelectItem value="day">Day</SelectItem>
                  <SelectItem value="week">Week</SelectItem>
                  <SelectItem value="month">Month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Label className="flex items-start gap-2 font-normal cursor-pointer">
              <Checkbox
                checked={includeList}
                onCheckedChange={(checked) => setIncludeList(checked === true)}
                className="mt-0.5"
              />
              <span>
                Include the list of registrations
                <span className="block text-xs text-muted-foreground">
                  Names, emails and dates of each new account and course enrollment (up to 5,000 of each).
                </span>
              </span>
            </Label>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="rounded-xl border-gray-200">
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              disabled={exporting || Boolean(rangeError)}
              className="rounded-lg bg-[#0052CC] hover:bg-[#003d99]"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
