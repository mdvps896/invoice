"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { FaTrash } from "react-icons/fa";
import { toast } from "sonner";

const METHODS = [
  ["cash", "Cash"],
  ["upi", "UPI"],
  ["bank_transfer", "Bank Transfer"],
  ["card", "Card"],
  ["cheque", "Cheque"],
  ["other", "Other"],
];

const methodLabel = (m) => (METHODS.find(([k]) => k === m)?.[1] ?? m ?? "-");
const money = (n) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d) => (d ? new Date(d).toLocaleDateString("en-IN") : "-");
const today = () => new Date().toISOString().split("T")[0];

/**
 * "Pay" popup: choose a service, see what is paid / pending on it and add
 * a payment (amount, date, type). `onChange` receives the refreshed invoice.
 */
export default function PaymentDialog({ invoice, open, onClose, onChange }) {
  const items = invoice?.items || [];
  const [itemId, setItemId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const item = useMemo(
    () => items.find((i) => String(i.id) === String(itemId)),
    [items, itemId]
  );

  // pick the first service that still has a balance when opened / after a payment
  useEffect(() => {
    if (!open) return;
    const current = items.find((i) => String(i.id) === String(itemId));
    if (!current || current.balance <= 0) {
      const next = items.find((i) => i.balance > 0);
      setItemId(next ? String(next.id) : "");
      setAmount(next ? String(next.balance) : "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoice]);

  const cur = invoice?.currency && invoice.currency !== "INR" ? `${invoice.currency} ` : "₹";

  const selectItem = (id) => {
    setItemId(id);
    const it = items.find((i) => String(i.id) === String(id));
    setAmount(it ? String(it.balance) : "");
    setError("");
  };

  const call = async (url, options) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, options);
      const data = await res.json();
      if (!res.ok) throw new Error(data.errors?.join(", ") || data.message || "Failed");
      onChange?.(data.invoice);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!item) return setError("Select a service");
    const ok = await call(`/api/invoices/${invoice._id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: item.id,
        amount: parseFloat(amount),
        paymentDate: date,
        paymentMethod: method,
        note,
      }),
    });
    if (ok) {
      setNote("");
      toast.success(`Payment of ${cur}${money(amount)} added successfully`);
      onClose();
    }
  };

  const remove = async (p) => {
    if (!confirm(`Remove this payment of ${cur}${money(p.amount)}?`)) return;
    const ok = await call(`/api/invoices/${invoice._id}/payments?paymentId=${p.id}`, {
      method: "DELETE",
    });
    if (ok) {
      setAmount("");
      toast.success("Payment removed");
    }
  };

  if (!invoice) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <h2 className="text-lg font-semibold">Add Payment · {invoice.invoiceNumber}</h2>
          <p className="text-sm text-gray-600">
            {invoice.customerName}
            {invoice.dueDate ? ` · Due date ${day(invoice.dueDate)}` : ""}
          </p>
        </DialogHeader>

        <form onSubmit={add} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
            <select
              value={itemId}
              onChange={(e) => selectItem(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              {items.map((i) => (
                <option key={i.id} value={i.id} disabled={i.balance <= 0}>
                  {i.description} — {i.balance <= 0 ? "Fully paid" : `Pending ${cur}${money(i.balance)}`}
                </option>
              ))}
            </select>
          </div>

          {item && (
            <>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-md bg-gray-50 p-2">
                  <div className="text-gray-500">Total</div>
                  <div className="font-semibold">{cur}{money(item.amount)}</div>
                </div>
                <div className="rounded-md bg-green-50 p-2">
                  <div className="text-gray-500">Paid</div>
                  <div className="font-semibold text-green-700">{cur}{money(item.paidAmount)}</div>
                </div>
                <div className="rounded-md bg-orange-50 p-2">
                  <div className="text-gray-500">Pending</div>
                  <div className="font-semibold text-orange-700">{cur}{money(item.balance)}</div>
                </div>
              </div>

              {item.history?.length > 0 && (
                <div className="text-sm">
                  <div className="font-medium text-gray-700 mb-1">Payments so far</div>
                  <table className="w-full">
                    <tbody>
                      {item.history.map((h, idx) => (
                        <tr key={h.id ?? `auto-${idx}`} className="border-b last:border-0">
                          <td className="py-1 text-gray-500">{day(h.date)}</td>
                          <td className="py-1">{methodLabel(h.method)}</td>
                          <td className="py-1 text-right font-medium">{cur}{money(h.amount)}</td>
                          <td className="py-1 pl-2 w-6">
                            {h.id && (
                              <button
                                type="button"
                                title="Remove payment"
                                onClick={() => remove(h)}
                                disabled={busy}
                                className="text-red-500 hover:text-red-700"
                              >
                                <FaTrash className="w-3 h-3" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {item.balance > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amount to pay
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      max={item.balance}
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    >
                      {METHODS.map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
                    <input
                      type="text"
                      maxLength={255}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="optional"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex items-center justify-between pt-1">
            <div className="text-sm text-gray-600">
              Invoice pending: <b className="text-orange-700">{cur}{money(invoice.remainingAmount)}</b>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md border border-gray-300 text-gray-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={busy || !item || item.balance <= 0}
                className="px-4 py-2 rounded-md bg-blue-600 text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : "Add Payment"}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
