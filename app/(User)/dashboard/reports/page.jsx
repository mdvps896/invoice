// app/(User)/dashboard/reports/page.jsx
"use client";
import React, { useState, useEffect } from "react";
import { Button, Input, NativeSelect } from "@/components/ui";
import {
  FaFilePdf,
  FaFileExcel,
  FaDownload,
  FaChartBar,
  FaFilter,
  FaRupeeSign,
  FaClock,
  FaFileInvoiceDollar,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationCircle,
} from "react-icons/fa";

const Reports = () => {
  const [timeRange, setTimeRange] = useState("last_6_months");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // Time range options
  const timeRanges = [
    { value: "today", label: "Today" },
    { value: "last_week", label: "Last Week" },
    { value: "last_month", label: "Last Month" },
    { value: "last_3_months", label: "Last 3 Months" },
    { value: "last_6_months", label: "Last 6 Months" },
    { value: "this_year", label: "This Year" },
    { value: "last_year", label: "Last Year" },
    { value: "all_time", label: "All Time" },
    { value: "custom", label: "Custom Range" },
  ];

  // Currency options
  const currencies = [
    { code: "all", name: "All Currencies" },
    { code: "INR", name: "Indian Rupee" },
    { code: "USD", name: "US Dollar" },
    { code: "EUR", name: "Euro" },
    { code: "GBP", name: "British Pound" },
    { code: "AED", name: "UAE Dirham" },
  ];

  // Status options - FIXED to include partially_paid
  const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "paid", label: "Paid Only" },
    { value: "partially_paid", label: "Partially Paid Only" },
    { value: "pending", label: "Pending Only" },
  ];

  // Set default custom dates
  useEffect(() => {
    const today = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(today.getMonth() - 1);

    setCustomStartDate(oneMonthAgo.toISOString().split("T")[0]);
    setCustomEndDate(today.toISOString().split("T")[0]);
  }, []);

  // Fetch report data
  const fetchReportData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        period: timeRange,
        status: statusFilter,
        currency: currencyFilter,
      });

      // Add custom dates if custom range is selected
      if (timeRange === "custom") {
        if (customStartDate) params.append("startDate", customStartDate);
        if (customEndDate) params.append("endDate", customEndDate);
      }

      const response = await fetch(`/api/reports/summary?${params}`);
      const data = await response.json();

      if (response.ok) {
        setReportData(data);
      } else {
        console.error("Error fetching report data:", data.message);
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Export to PDF
  const exportToPDF = async () => {
    setExportLoading("pdf");
    try {
      const params = new URLSearchParams({
        period: timeRange,
        status: statusFilter,
        currency: currencyFilter,
        type: "pdf",
      });

      if (timeRange === "custom") {
        if (customStartDate) params.append("startDate", customStartDate);
        if (customEndDate) params.append("endDate", customEndDate);
      }

      const response = await fetch(`/api/reports/export?${params}`);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `business-report-${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error exporting PDF:", error);
    } finally {
      setExportLoading(false);
    }
  };

  // Export to Excel
  const exportToExcel = async () => {
    setExportLoading("excel");
    try {
      const params = new URLSearchParams({
        period: timeRange,
        status: statusFilter,
        currency: currencyFilter,
        type: "excel",
      });

      if (timeRange === "custom") {
        if (customStartDate) params.append("startDate", customStartDate);
        if (customEndDate) params.append("endDate", customEndDate);
      }

      const response = await fetch(`/api/reports/export?${params}`);
      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `business-report-${
        new Date().toISOString().split("T")[0]
      }.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error exporting Excel:", error);
    } finally {
      setExportLoading(false);
    }
  };

  // Validate custom dates
  const validateCustomDates = () => {
    if (timeRange !== "custom") return true;

    if (!customStartDate || !customEndDate) {
      alert("Please select both start and end dates for custom range");
      return false;
    }

    if (new Date(customStartDate) > new Date(customEndDate)) {
      alert("Start date cannot be after end date");
      return false;
    }

    return true;
  };

  // Handle generate report with validation
  const handleGenerateReport = () => {
    if (!validateCustomDates()) return;
    fetchReportData();
  };

  // Handle export with validation
  const handleExport = (type) => {
    if (!validateCustomDates()) return;
    if (type === "pdf") exportToPDF();
    if (type === "excel") exportToExcel();
  };

  // Fetch data when filters change (except custom dates)
  useEffect(() => {
    if (timeRange !== "custom") {
      fetchReportData();
    }
  }, [timeRange, statusFilter, currencyFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Business Reports</h1>
          <p className="mt-2 text-sm text-gray-600">
            Comprehensive business insights with currency conversion (All
            amounts converted to INR)
          </p>
        </div>
        <div className="mt-4 lg:mt-0 flex space-x-3">
          <Button variant="plain"
            onClick={() => handleExport("pdf")}
            disabled={exportLoading === "pdf" || !reportData}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors"
          >
            <FaFilePdf className="w-4 h-4 mr-2" />
            {exportLoading === "pdf" ? "Generating..." : "Export PDF"}
          </Button>
          <Button variant="plain"
            onClick={() => handleExport("excel")}
            disabled={exportLoading === "excel" || !reportData}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-colors"
          >
            <FaFileExcel className="w-4 h-4 mr-2" />
            {exportLoading === "excel" ? "Generating..." : "Export Excel"}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex items-center mb-4">
          <FaFilter className="w-5 h-5 text-gray-500 mr-2" />
          <h2 className="text-lg font-semibold text-gray-900">
            Report Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Time Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Time Period
            </label>
            <NativeSelect
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {timeRanges.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Invoice Status
            </label>
            <NativeSelect
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          {/* Currency Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Currency
            </label>
            <NativeSelect
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {/* Custom Date Range */}
        {timeRange === "custom" && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center mb-3">
              <FaCalendarAlt className="w-4 h-4 text-gray-500 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">
                Custom Date Range
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <Input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-500">
              Selected range: {customStartDate} to {customEndDate}
            </div>
          </div>
        )}

        {/* Apply Filters Button */}
        <div className="mt-6 flex justify-end">
          <Button variant="plain"
            onClick={handleGenerateReport}
            disabled={loading}
            className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
          >
            <FaChartBar className="w-4 h-4 mr-2" />
            {loading ? "Loading..." : "Generate Report"}
          </Button>
        </div>
      </div>

      {/* Summary Cards - UPDATED with correct calculations */}
      {reportData && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total Expected Revenue */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Expected Revenue (INR)
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    ₹{reportData.totalExpectedRevenue?.toLocaleString("en-IN") || 0}
                  </p>
                  <p className="text-sm text-blue-600 mt-1">
                    {reportData.totalInvoices} total invoices
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <FaFileInvoiceDollar className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Total Paid */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Total Paid (INR)
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    ₹{reportData.totalPaid?.toLocaleString("en-IN") || 0}
                  </p>
                  <p className="text-sm text-green-600 mt-1">
                    {reportData.paidInvoices} paid invoices
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <FaCheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>

            {/* Total Pending */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Total Pending (INR)
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    ₹{reportData.totalPending?.toLocaleString("en-IN") || 0}
                  </p>
                  <p className="text-sm text-red-600 mt-1">
                    {reportData.pendingInvoices} pending
                  </p>
                </div>
                <div className="p-3 bg-red-100 rounded-lg">
                  <FaClock className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </div>

            {/* Partially Paid - NEW */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Partially Paid
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {reportData.partiallyPaidInvoices || 0}
                  </p>
                  <p className="text-sm text-orange-600 mt-1">
                    In progress
                  </p>
                </div>
                <div className="p-3 bg-orange-100 rounded-lg">
                  <FaExclamationCircle className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Verification Card */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-sm border border-blue-200 p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg bg-blue-100">
                <FaRupeeSign className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Financial Summary
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Expected Revenue</p>
                    <p className="text-xl font-bold text-gray-800">
                      ₹{reportData.totalExpectedRevenue?.toLocaleString("en-IN") || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Amount Received</p>
                    <p className="text-xl font-bold text-green-600">
                      ₹{reportData.totalPaid?.toLocaleString("en-IN") || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Amount Pending</p>
                    <p className="text-xl font-bold text-red-600">
                      ₹{reportData.totalPending?.toLocaleString("en-IN") || 0}
                    </p>
                  </div>
                </div>
                <div className="mt-4 text-xs text-gray-500">
                  ✓ Verification: Paid (₹{reportData.totalPaid?.toLocaleString("en-IN") || 0}) + 
                  Pending (₹{reportData.totalPending?.toLocaleString("en-IN") || 0}) = 
                  Total (₹{((reportData.totalPaid || 0) + (reportData.totalPending || 0)).toLocaleString("en-IN")})
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Invoices Table - UPDATED to show partially_paid status */}
      {reportData && reportData.invoices && reportData.invoices.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Invoice Details ({reportData.invoices.length} invoices)
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Invoice Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Billing Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Services
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount (Original)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount (INR)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reportData.invoices.map((invoice) => (
                  <tr key={invoice._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {invoice.invoiceNumber}
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(invoice.date).toLocaleDateString("en-IN")}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {invoice.customerName}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          invoice.billingType === "gst"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {invoice.billingType.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {invoice.items && invoice.items.length > 0
                          ? invoice.items
                              .map((item) => item.description)
                              .join(", ")
                          : "No items"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <span className="font-medium">{invoice.currency}</span>{" "}
                        {invoice.total?.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-blue-600">
                        ₹{invoice.totalINR?.toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          invoice.status === "paid"
                            ? "bg-green-100 text-green-800"
                            : invoice.status === "partially_paid"
                            ? "bg-orange-100 text-orange-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {invoice.status === "partially_paid"
                          ? "Partially Paid"
                          : invoice.status.charAt(0).toUpperCase() +
                            invoice.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {(!reportData ||
        !reportData.invoices ||
        reportData.invoices.length === 0) &&
        !loading && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <FaChartBar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Data Available
            </h3>
            <p className="text-gray-500 mb-6">
              No invoices found for the selected filters. Try adjusting your
              criteria.
            </p>
            <Button variant="plain"
              onClick={handleGenerateReport}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <FaDownload className="w-4 h-4 mr-2" />
              Refresh Data
            </Button>
          </div>
        )}

      {/* Loading State */}
      {loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            Generating report with currency conversion...
          </p>
        </div>
      )}
    </div>
  );
};

export default Reports;