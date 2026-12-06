"use client";
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui";
import {
  FaArrowLeft,
  FaDownload,
  FaPrint,
  FaEdit,
  FaRupeeSign,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaExclamationTriangle,
  FaCheckCircle,
} from "react-icons/fa";
import { useRouter, useParams } from "next/navigation";
import { generateInvoicePDF } from "@/lib/pdfGenerator";
import PaymentDialog from "@/components/PaymentDialog";

const ViewInvoice = () => {
  const router = useRouter();
  const params = useParams();
  const invoiceId = params.id;

  const [invoice, setInvoice] = useState(null);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  useEffect(() => {
    fetchInvoiceData();
    fetchCompanySettings();
  }, [invoiceId]);

  const fetchInvoiceData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/invoices/${invoiceId}`);

      if (!res.ok) {
        throw new Error("Failed to fetch invoice data");
      }

      const invoiceData = await res.json();
      setInvoice(invoiceData);
    } catch (err) {
      console.error("Error fetching invoice:", err);
      setError("Failed to load invoice data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanySettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setCompanySettings(data);
      }
    } catch (error) {
      console.error("Error fetching company settings:", error);
    }
  };

  const handleGeneratePDF = async () => {
    if (!invoice || !companySettings) return;

    try {
      setGeneratingPDF(true);
      await generateInvoicePDF(invoice, companySettings);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error generating PDF. Please try again.");
    } finally {
      setGeneratingPDF(false);
    }
  };

  const handleEdit = () => {
    router.push(`/dashboard/invoices/${invoiceId}/edit`);
  };

  const formatAddress = (address) => {
    if (!address) return "";
    if (typeof address === "string") return address;

    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.pincode) parts.push(address.pincode);
    if (address.country && address.country !== "India")
      parts.push(address.country);

    return parts.join(", ");
  };

  const getStatusColor = (status) => {
    const statusStyles = {
      paid: "bg-green-100 text-green-800 border-green-200",
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      partially_paid: "bg-orange-100 text-orange-800 border-orange-200",
      draft: "bg-gray-100 text-gray-800 border-gray-200",
      sent: "bg-blue-100 text-blue-800 border-blue-200",
      overdue: "bg-red-100 text-red-800 border-red-200",
    };
    return statusStyles[status] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getCurrencySymbol = (currency) => {
    const symbols = {
      INR: "₹",
      USD: "$",
      EUR: "€",
      GBP: "£",
      JPY: "¥",
      CAD: "C$",
      AUD: "A$",
      CHF: "CHF",
      CNY: "¥",
      SGD: "S$",
      AED: "AED",
      SAR: "SAR",
      QAR: "QR",
      KRW: "₩",
      THB: "฿",
      MYR: "RM",
      IDR: "Rp",
      PHP: "₱",
      VND: "₫",
      BDT: "৳",
      PKR: "₨",
      LKR: "Rs",
      NPR: "Rs",
      MMK: "K",
      BRL: "R$",
      RUB: "₽",
      ZAR: "R",
    };
    return symbols[currency] || currency;
  };

  const formatPaymentMethod = (method) => {
    const methods = {
      cash: "Cash",
      upi: "UPI",
      bank_transfer: "Bank Transfer",
      card: "Credit/Debit Card",
      cheque: "Cheque",
      other: "Other",
    };
    return methods[method] || method;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading invoice...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-lg text-red-600 mb-4">{error}</p>
          <Button variant="plain"
            onClick={fetchInvoiceData}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-lg text-gray-600">Invoice not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Button variant="plain"
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-800"
          >
            <FaArrowLeft className="w-5 h-5 mr-2" />
            Back to Invoices
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Invoice Details
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Viewing invoice {invoice.invoiceNumber}
            </p>
          </div>
        </div>
        <div className="mt-4 lg:mt-0 flex space-x-3">
          {invoice.status !== "paid" && (
            <Button variant="plain"
              onClick={() => setPayOpen(true)}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <FaRupeeSign className="w-4 h-4 mr-2" />
              Pay
            </Button>
          )}
          <Button variant="plain"
            onClick={handleEdit}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <FaEdit className="w-4 h-4 mr-2" />
            Edit Invoice
          </Button>
          <Button variant="plain"
            onClick={handleGeneratePDF}
            disabled={generatingPDF}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
          >
            <FaDownload className="w-4 h-4 mr-2" />
            {generatingPDF ? "Generating..." : "Download PDF"}
          </Button>
        </div>
      </div>

      <PaymentDialog
        invoice={invoice}
        open={payOpen}
        onClose={() => setPayOpen(false)}
        onChange={(inv) => setInvoice(inv)}
      />

      {/* Invoice Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Invoice Header */}
        <div className="p-8 border-b border-gray-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">INVOICE</h2>
              <p className="text-gray-600 mt-1">{invoice.invoiceNumber}</p>
            </div>
            <div className="mt-4 lg:mt-0 flex items-center space-x-4">
              <span
                className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium border ${getStatusColor(
                  invoice.status
                )}`}
              >
                {invoice.status === "partially_paid"
                  ? "Partially Paid"
                  : invoice.status.charAt(0).toUpperCase() +
                    invoice.status.slice(1)}
              </span>

              {/* Payment Status Badge */}
              {invoice.paidAmount > 0 && (
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                    invoice.remainingAmount === 0
                      ? "bg-green-100 text-green-800"
                      : "bg-orange-100 text-orange-800"
                  }`}
                >
                  {invoice.remainingAmount === 0
                    ? "Fully Paid"
                    : "Partially Paid"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Company and Customer Info */}
        <div className="p-8 border-b border-gray-200">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Company Info */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                From:
              </h3>
              <div className="space-y-2">
                <p className="font-medium text-gray-900">
                  {companySettings?.companyName || "MD Consultancy"}
                </p>
                {companySettings?.email && (
                  <div className="flex items-center text-gray-600">
                    <FaEnvelope className="w-4 h-4 mr-2" />
                    {companySettings.email}
                  </div>
                )}
                {companySettings?.phone && (
                  <div className="flex items-center text-gray-600">
                    <FaPhone className="w-4 h-4 mr-2" />
                    {companySettings.phone}
                  </div>
                )}
                {companySettings?.address && (
                  <div className="flex items-start text-gray-600">
                    <FaMapMarkerAlt className="w-4 h-4 mr-2 mt-1 flex-shrink-0" />
                    <span>{formatAddress(companySettings.address)}</span>
                  </div>
                )}
                {companySettings?.gstNumber && (
                  <p className="text-sm text-gray-600">
                    <strong>GSTIN:</strong> {companySettings.gstNumber}
                  </p>
                )}
              </div>
            </div>

            {/* Customer Info */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Bill To:
              </h3>
              <div className="space-y-2">
                <p className="font-medium text-gray-900">
                  {invoice.customerName}
                </p>

                {invoice.customerEmail && (
                  <div className="flex items-center text-gray-600">
                    <FaEnvelope className="w-4 h-4 mr-2" />
                    {invoice.customerEmail}
                  </div>
                )}

                {invoice.customerPhone && (
                  <div className="flex items-center text-gray-600">
                    <FaPhone className="w-4 h-4 mr-2" />
                    {invoice.customerPhoneCode} {invoice.customerPhone}
                  </div>
                )}

                {invoice.customerAddress && (
                  <div className="flex items-start text-gray-600">
                    <FaMapMarkerAlt className="w-4 h-4 mr-2 mt-1 flex-shrink-0" />
                    <span>{invoice.customerAddress}</span>
                  </div>
                )}

                {invoice.customerCountry &&
                  invoice.customerCountry !== "India" && (
                    <p className="text-sm text-gray-600">
                      <strong>Country:</strong> {invoice.customerCountry}
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Details */}
        <div className="p-8 border-b border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm font-medium text-gray-600">Invoice Date</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date(invoice.date).toLocaleDateString("en-IN")}
              </p>
            </div>
            {invoice.dueDate && (
              <div>
                <p className="text-sm font-medium text-gray-600">Due Date</p>
                <p className="text-lg font-semibold text-gray-900">
                  {new Date(invoice.dueDate).toLocaleDateString("en-IN")}
                </p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-600">Currency</p>
              <p className="text-lg font-semibold text-gray-900">
                {invoice.currency}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Billing Type</p>
              <p className="text-lg font-semibold text-gray-900 uppercase">
                {invoice.billingType === "gst" ? "GST" : "Non-GST"}
              </p>
            </div>
            {invoice.paymentMethod && (
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Payment Method
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatPaymentMethod(invoice.paymentMethod)}
                </p>
              </div>
            )}
          </div>

          {/* PDF Options Info */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div className="flex items-center">
              <span className="font-medium mr-2">QR Code:</span>
              <span>{invoice.includeQrCode ? "Included" : "Not Included"}</span>
            </div>
            <div className="flex items-center">
              <span className="font-medium mr-2">Stamp:</span>
              <span>{invoice.includeStamp ? "Included" : "Not Included"}</span>
            </div>
            <div className="flex items-center">
              <span className="font-medium mr-2">Banner:</span>
              <span>{invoice.includeBanner ? "Included" : "Not Included"}</span>
            </div>
          </div>
        </div>

        {/* Items Table - UPDATED WITH SAC NUMBER */}
        <div className="p-8 border-b border-gray-200">
          {/* Desktop Table (hidden on mobile) */}
          <div className="hidden md:block">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Items</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                      Description
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">
                      SAC Number
                    </th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">
                      Qty
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-700">
                      Rate
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-700">
                      Discount
                    </th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-gray-700">
                      Payment Status
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-700">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr
                      key={index}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-4 px-4 text-sm text-gray-900">
                        {item.description}
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-900">
                        {item.sacNumber || "-"}
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-900 text-center">
                        {item.quantity}
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-900 text-right">
                        {getCurrencySymbol(invoice.currency)}
                        {item.rate.toFixed(2)}
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-900 text-right">
                        {item.discount > 0 ? (
                          <span className="text-red-600">
                            -{getCurrencySymbol(invoice.currency)}
                            {item.discount.toFixed(2)}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {item.isPaid ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                            <FaCheckCircle className="w-3 h-3 mr-1" />
                            Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                            <FaExclamationTriangle className="w-3 h-3 mr-1" />
                            Pending
                          </span>
                        )}
                        {item.paymentDate && (
                          <div className="text-xs text-gray-500 mt-1">
                            {new Date(item.paymentDate).toLocaleDateString()}
                          </div>
                        )}
                        {item.paymentMethod && (
                          <div className="text-xs text-gray-500 capitalize">
                            {item.paymentMethod.replace("_", " ")}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-900 text-right font-medium">
                        {getCurrencySymbol(invoice.currency)}
                        {item.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile View (visible on mobile) */}
          <div className="md:hidden">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Items</h4>
            <div className="space-y-4">
              {invoice.items.map((item, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">
                        Description:
                      </span>
                      <span className="text-gray-900">{item.description}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">
                        SAC Number:
                      </span>
                      <span className="text-gray-900">
                        {item.sacNumber || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">
                        Quantity:
                      </span>
                      <span className="text-gray-900">{item.quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">Rate:</span>
                      <span className="text-gray-900">
                        {getCurrencySymbol(invoice.currency)}
                        {item.rate.toFixed(2)}
                      </span>
                    </div>
                    {item.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700">
                          Discount:
                        </span>
                        <span className="text-red-600">
                          -{getCurrencySymbol(invoice.currency)}
                          {item.discount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">
                        Payment Status:
                      </span>
                      <span
                        className={
                          item.isPaid ? "text-green-600" : "text-yellow-600"
                        }
                      >
                        {item.isPaid ? "Paid" : "Pending"}
                      </span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="font-bold text-gray-700">Amount:</span>
                      <span className="font-bold text-gray-900">
                        {getCurrencySymbol(invoice.currency)}
                        {item.amount.toFixed(2)}
                      </span>
                    </div>
                    {item.paymentDate && (
                      <div className="text-xs text-gray-500">
                        Paid on:{" "}
                        {new Date(item.paymentDate).toLocaleDateString()}
                      </div>
                    )}
                    {item.paymentMethod && (
                      <div className="text-xs text-gray-500 capitalize">
                        Method: {item.paymentMethod.replace("_", " ")}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment history (per service) */}
        {invoice.items?.some((i) => i.history?.length > 0) && (
          <div className="p-8 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment History</h3>
            <div className="space-y-5">
              {invoice.items
                .filter((i) => i.history?.length > 0)
                .map((i) => (
                  <div key={i._id}>
                    <div className="font-medium text-gray-800 mb-1">{i.description}</div>
                    <table className="w-full max-w-md text-sm">
                      <thead>
                        <tr className="bg-gray-100 text-gray-600">
                          <th className="text-left px-2 py-1 w-8">#</th>
                          <th className="text-left px-2 py-1">Date</th>
                          <th className="text-left px-2 py-1">Type</th>
                          <th className="text-right px-2 py-1">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {i.history.map((h, n) => (
                          <tr key={h.id ?? `a${n}`} className="border-b">
                            <td className="px-2 py-1">{n + 1}</td>
                            <td className="px-2 py-1">{h.date ? new Date(h.date).toLocaleDateString("en-IN") : "-"}</td>
                            <td className="px-2 py-1 capitalize">{(h.method || "-").replace("_", " ")}</td>
                            <td className="px-2 py-1 text-right">{getCurrencySymbol(invoice.currency)}{h.amount.toFixed(2)}</td>
                          </tr>
                        ))}
                        <tr className="font-semibold">
                          <td colSpan={3} className="px-2 py-1 text-right">Total Paid:</td>
                          <td className="px-2 py-1 text-right">{getCurrencySymbol(invoice.currency)}{i.paidAmount.toFixed(2)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Totals - UPDATED WITH PAYMENT TRACKING */}
        <div className="p-8 border-b border-gray-200">
          <div className="max-w-md ml-auto space-y-3">
            <div className="flex justify-between text-lg">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-semibold text-gray-900">
                {getCurrencySymbol(invoice.currency)}
                {invoice.subtotal.toFixed(2)}
              </span>
            </div>

            {invoice.billingType === "gst" && invoice.taxAmount > 0 && (
              <div className="flex justify-between text-lg">
                <span className="text-gray-600">GST ({invoice.taxRate}%):</span>
                <span className="font-semibold text-gray-900">
                  {getCurrencySymbol(invoice.currency)}
                  {invoice.taxAmount.toFixed(2)}
                </span>
              </div>
            )}

            {/* Payment Tracking Section */}
            {invoice.paidAmount > 0 && (
              <>
                <div className="flex justify-between text-lg border-t pt-3">
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-semibold text-gray-900">
                    {getCurrencySymbol(invoice.currency)}
                    {invoice.total.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-lg text-green-600">
                  <span className="font-medium">Amount Paid:</span>
                  <span className="font-semibold">
                    - {getCurrencySymbol(invoice.currency)}
                    {invoice.paidAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-xl border-t pt-3">
                  <span className="font-bold text-gray-900">
                    Remaining Amount:
                  </span>
                  <span
                    className={`font-bold ${
                      invoice.remainingAmount === 0
                        ? "text-green-600"
                        : "text-orange-600"
                    }`}
                  >
                    {getCurrencySymbol(invoice.currency)}
                    {invoice.remainingAmount.toFixed(2)}
                    {invoice.remainingAmount === 0 && " ✓"}
                  </span>
                </div>
              </>
            )}

            {/* Original total when no payments */}
            {(!invoice.paidAmount || invoice.paidAmount === 0) && (
              <div className="flex justify-between text-xl border-t pt-3">
                <span className="font-bold text-gray-900">Total:</span>
                <span className="font-bold text-blue-600">
                  {getCurrencySymbol(invoice.currency)}
                  {invoice.total.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="p-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notes</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="px-8 py-6 bg-gray-50 border-t border-gray-200">
          <div className="text-center text-sm text-gray-500">
            <p>Thank you for your business!</p>
            {companySettings?.companyName && (
              <p className="mt-1">{companySettings.companyName}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewInvoice;
