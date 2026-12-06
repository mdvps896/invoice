//dashboard/invoices/page.jsx
"use client";
import React, { useState, useEffect } from "react";
import { Button, Input, NativeSelect } from "@/components/ui";
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaEye,
  FaFilePdf,
  FaRupeeSign,
  FaFilter,
  FaExclamationTriangle,
  FaTrash,
} from "react-icons/fa";
import { useRouter } from "next/navigation";
import { generateInvoicePDF } from "@/lib/pdfGenerator";
import PaymentDialog from "@/components/PaymentDialog";

const InvoicesPage = () => {
  const router = useRouter();
  const [invoices, setInvoices] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [downloadingPdf, setDownloadingPdf] = useState(null);
  const [payInvoiceId, setPayInvoiceId] = useState(null);
  const payInvoice = invoices.find((i) => i._id === payInvoiceId) || null;

  // Fetch invoices from API
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/invoices");

      if (!res.ok) {
        throw new Error("Failed to fetch invoices");
      }

      const data = await res.json();
      setInvoices(data);
    } catch (err) {
      console.error("Error fetching invoices:", err);
      setError("Failed to load invoices. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch company settings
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

  useEffect(() => {
    fetchInvoices();
    fetchCompanySettings();
  }, []);

  // Filter invoices based on search and status
  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.customerName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleDownloadPDF = async (invoice) => {
    if (!companySettings) {
      alert("Company settings not loaded. Please try again.");
      return;
    }

    setDownloadingPdf(invoice._id);

    try {
      // Get customer data if available
      let customerData = null;
      if (invoice.customer && typeof invoice.customer === "object") {
        customerData = {
          name: invoice.customer.name,
          email: invoice.customer.email,
          phone: invoice.customer.phone,
          address: invoice.customer.address, // This should now be available
        };
      }

      const pdfInvoiceData = {
        ...invoice,
        items: invoice.items || [],
        customerName: invoice.customerName || "Customer",
        invoiceNumber: invoice.invoiceNumber || "INV-0000",
        date: invoice.date || new Date().toISOString().split("T")[0],
        currency: invoice.currency || "INR",
        status: invoice.status || "draft",
        billingType: invoice.billingType || "non-gst",
        taxRate: invoice.taxRate || 0,
        subtotal: invoice.subtotal || 0,
        taxAmount: invoice.taxAmount || 0,
        total: invoice.total || 0,
        notes: invoice.notes || "",
      };

      await generateInvoicePDF(pdfInvoiceData, companySettings, customerData);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error generating PDF. Please try again.");
    } finally {
      setDownloadingPdf(null);
    }
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      paid: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      overdue: "bg-red-100 text-red-800",
      draft: "bg-gray-100 text-gray-800",
      sent: "bg-blue-100 text-blue-800",
    };

    return (
      <span
        className={`px-2 py-1 text-xs rounded-full ${
          statusStyles[status] || "bg-gray-100 text-gray-800"
        }`}
      >
        {status ? status.charAt(0).toUpperCase() + status.slice(1) : "Draft"}
      </span>
    );
  };

  const handleDelete = async (invoiceId, invoiceNumber) => {
    if (
      confirm(
        `Are you sure you want to permanently delete invoice "${invoiceNumber}"? This action cannot be undone.`
      )
    ) {
      try {
        const res = await fetch(`/api/invoices/${invoiceId}`, {
          method: "DELETE",
        });

        if (res.ok) {
          // Refresh the invoices list
          fetchInvoices();
          alert("Invoice deleted successfully!");
        } else {
          alert("Error deleting invoice");
        }
      } catch (error) {
        console.error("Error deleting invoice:", error);
        alert("Error deleting invoice");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading invoices...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <FaExclamationTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-lg text-red-600 mb-4">{error}</p>
          <Button variant="plain"
            onClick={fetchInvoices}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <PaymentDialog
        invoice={payInvoice}
        open={!!payInvoice}
        onClose={() => setPayInvoiceId(null)}
        onChange={(inv) =>
          setInvoices((list) => list.map((i) => (i._id === inv._id ? inv : i)))
        }
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Invoices</h1>
          <p className="text-gray-600">Manage and view all your invoices</p>
        </div>
        <Button variant="plain"
          onClick={() => router.push("/dashboard/invoices/create")}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 mt-4 sm:mt-0"
        >
          <FaPlus className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Total Invoices
              </p>
              <p className="text-2xl font-bold text-blue-600 mt-2">
                {invoices.length}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaFilePdf className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Paid</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {invoices.filter((inv) => inv.status === "paid").length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <FaFilePdf className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600 mt-2">
                {invoices.filter((inv) => inv.status === "pending").length}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <FaFilePdf className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

    
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by invoice number or customer name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <FaFilter className="w-4 h-4 text-gray-400" />
            <NativeSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </NativeSelect>
          </div>
        </div>
      </div>

      {/* Invoices Grid/List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredInvoices.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FaFilePdf className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {invoices.length === 0 ? "No invoices yet" : "No invoices found"}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchTerm || statusFilter !== "all"
                ? "Try changing your search term or filters."
                : "Get started by creating your first invoice."}
            </p>
            {!searchTerm && statusFilter === "all" && invoices.length === 0 && (
              <Button variant="plain"
                onClick={() => router.push("/dashboard/invoices/create")}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <FaPlus className="w-4 h-4 mr-2" />
                Create Your First Invoice
              </Button>
            )}
          </div>
        ) : (
          filteredInvoices.map((invoice) => (
            <div
              key={invoice._id}
              className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow"
            >
              {/* Invoice Header */}
              <div className="p-6 border-b">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 mb-1">
                      {invoice.invoiceNumber}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {invoice.customerName}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {invoice.status !== "paid" && (
                      <Button variant="plain"
                        onClick={() => setPayInvoiceId(invoice._id)}
                        className="text-purple-600 hover:text-purple-800 p-1"
                        title="Add Payment"
                      >
                        <FaRupeeSign className="w-4 h-4" />
                      </Button>
                    )}
                    <Button variant="plain"
                      onClick={() =>
                        router.push(`/dashboard/invoices/${invoice._id}/edit`)
                      }
                      className="text-green-600 hover:text-green-800 p-1"
                      title="Edit Invoice"
                    >
                      <FaEdit className="w-4 h-4" />
                    </Button>
                    <Button variant="plain"
                      onClick={() =>
                        handleDelete(invoice._id, invoice.invoiceNumber)
                      }
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete Invoice"
                    >
                      <FaTrash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    {new Date(invoice.date).toLocaleDateString("en-IN")}
                  </div>
                  {getStatusBadge(invoice.status)}
                </div>
              </div>

              {/* Invoice Details */}
              <div className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Amount:</span>
                    <span className="font-semibold text-gray-800 flex items-center">
                      {invoice.total?.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Currency:</span>
                    <span className="font-medium text-gray-800">
                      {invoice.currency}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Type:</span>
                    <span className="font-medium text-gray-800 uppercase">
                      {invoice.billingType === "gst" ? "GST" : "Non-GST"}
                    </span>
                  </div>

                  {invoice.taxRate > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Tax Rate:</span>
                      <span className="font-medium text-gray-800">
                        {invoice.taxRate}%
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="px-6 py-4 bg-gray-50 border-t">
                <div className="flex items-center justify-between">
                  <Button variant="plain"
                    onClick={() =>
                      router.push(`/dashboard/invoices/${invoice._id}`)
                    }
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
                  >
                    <FaEye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                  <Button variant="plain"
                    onClick={() => handleDownloadPDF(invoice)}
                    disabled={downloadingPdf === invoice._id}
                    className="text-purple-600 hover:text-purple-800 text-sm font-medium flex items-center disabled:opacity-50"
                    title="Download PDF"
                  >
                    <FaFilePdf className="w-4 h-4 mr-2" />
                    {downloadingPdf === invoice._id
                      ? "Downloading..."
                      : "Download PDF"}
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default InvoicesPage;
