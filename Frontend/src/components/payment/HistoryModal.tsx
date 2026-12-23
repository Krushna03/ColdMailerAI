import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldCheck } from "lucide-react";
import { formatDate, formatDaysLabel } from "./utils";

interface HistoryModalProps {
  open: boolean;
  paymentHistory?: any;
  loading: boolean;
  onClose: () => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ open, paymentHistory, loading, onClose }) => {
  if (!paymentHistory) return null;

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-3xl gap-0 overflow-hidden border border-white/10 bg-surface-900 p-0 text-white shadow-none sm:rounded-lg">
        <DialogHeader className="border-b border-white/10 bg-surface-950 px-6 py-4 pr-12 text-left">
          <DialogTitle className="text-base font-semibold text-white">
            Latest billing snapshot
          </DialogTitle>
          <DialogDescription className="text-xs text-gray-400">
            Payment history and current subscription record.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-surface-950 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Current plan
              </p>
              <p className="mt-2 font-mono text-base font-semibold text-white">
                {paymentHistory.currentPlan || "Free"}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Status: {paymentHistory.isPaidUser ? "Active" : "Free Plan"}
              </p>
            </div>

            <div className="rounded-lg border border-white/10 bg-surface-950 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Member since
              </p>
              <p className="mt-2 font-mono text-base font-semibold text-white">
                {formatDate(paymentHistory.memberSince)}
              </p>
              <p className="mt-1 text-xs text-gray-400">Automatic billing records enabled</p>
            </div>

            <div className="rounded-lg border border-white/10 bg-surface-950 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Plan expires
              </p>
              <p className="mt-2 font-mono text-base font-semibold text-white">
                {paymentHistory.planExpiresAt ? formatDate(paymentHistory.planExpiresAt) : "--"}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {paymentHistory.planExpiresAt
                  ? typeof paymentHistory.daysUntilExpiry === "number" && paymentHistory.daysUntilExpiry > 0
                    ? `${formatDaysLabel(paymentHistory.daysUntilExpiry)} remaining`
                    : "Renew to keep premium access"
                  : "Upgrade to unlock reminders"}
                {paymentHistory.planExpiresAt && paymentHistory.reminderWindowInDays
                  ? ` · Reminder ${paymentHistory.reminderWindowInDays} days prior`
                  : ""}
              </p>
            </div>
          </div>

          {paymentHistory.paymentInfo ? (
            <div className="space-y-1.5 rounded-lg border border-white/10 bg-surface-950 p-4 text-xs text-gray-300">
              <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-300" />
                Last payment
              </div>
              <p>
                <span className="text-gray-400">Payment ID:</span>{" "}
                <span className="font-mono text-white">
                  {paymentHistory.paymentInfo.razorpay_payment_id}
                </span>
              </p>
              <p>
                <span className="text-gray-400">Order ID:</span>{" "}
                <span className="font-mono text-white">
                  {paymentHistory.paymentInfo.razorpay_order_id}
                </span>
              </p>
              <p>
                <span className="text-gray-400">Date:</span>{" "}
                <span className="font-mono text-white">
                  {formatDate(paymentHistory.paymentInfo.paymentDate)}
                </span>
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-surface-950 p-4 text-xs text-gray-400">
              No payments recorded yet. Complete your first upgrade to see the full audit trail here.
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-white/10 bg-surface-950 px-6 py-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-8 rounded-md border-white/15 bg-surface-900 px-3 text-xs font-medium text-white hover:bg-white/5 shadow-none"
          >
            {loading ? "Closing..." : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HistoryModal;
