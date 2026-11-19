"use client";

import { useState, useEffect, useRef } from "react";
import { Button, Input, NativeSelect, Textarea } from "@/components/ui";
import {
  Search,
  Calendar,
  Filter,
  TrendingUp,
  TrendingDown,
  Plus,
  Edit,
  Trash2,
  X,
  Save,
  DollarSign,
  FileText,
} from "lucide-react";

export default function ProfitsPage() {
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [customSpending, setCustomSpending] = useState([]);
  const [filteredSpending, setFilteredSpending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [spendingLoading, setSpendingLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [profitAmount, setProfitAmount] = useState("");
  const [lossAmount, setLossAmount] = useState("");
  const [isLoss, setIsLoss] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [invoicesPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Custom Spending Modal States
  const [showSpendingModal, setShowSpendingModal] = useState(false);
  const [editingSpending, setEditingSpending] = useState(null);
  const [spendingForm, setSpendingForm] = useState({
    description: "",
    amount: "",
    currency: "INR",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "cash",
    notes: "",
    vendor: "",
    isRecurring: false,
    recurrencePeriod: "",
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [spendingSearchTerm, setSpendingSearchTerm] = useState("");
  const [timePeriod, setTimePeriod] = useState("all_time");
  const [spendingTimePeriod, setSpendingTimePeriod] = useState("all_time");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showSpendingDateFilter, setShowSpendingDateFilter] = useState(false);

  // Exchange rates state
  const [exchangeRates, setExchangeRates] = useState({});
  const [exchangeRatesLoading, setExchangeRatesLoading] = useState(true);

  // Time period options
  const timePeriods = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "this_week", label: "This Week" },
    { value: "last_week", label: "Last Week" },
    { value: "this_month", label: "This Month" },
    { value: "last_6_months", label: "Last 6 Months" },
    { value: "this_year", label: "This Year" },
    { value: "last_year", label: "Last Year" },
    { value: "all_time", label: "All Time" },
    { value: "custom", label: "Custom Range" },
  ];

  // Ref for dropdowns
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const spendingDropdownRef = useRef(null);
  const spendingButtonRef = useRef(null);

  // Set default custom dates
  useEffect(() => {
    const today = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(today.getMonth() - 1);

    setCustomStartDate(oneMonthAgo.toISOString().split("T")[0]);
    setCustomEndDate(today.toISOString().split("T")[0]);
  }, []);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showDateFilter &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setShowDateFilter(false);
      }

      if (
        showSpendingDateFilter &&
        spendingDropdownRef.current &&
        !spendingDropdownRef.current.contains(event.target) &&
        spendingButtonRef.current &&
        !spendingButtonRef.current.contains(event.target)
      ) {
        setShowSpendingDateFilter(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDateFilter, showSpendingDateFilter]);

  // Calculate total pages for pagination
  useEffect(() => {
    const totalPages = Math.ceil(filteredInvoices.length / invoicesPerPage);
    setTotalPages(totalPages || 1);
    
    // Reset to page 1 if current page exceeds total pages
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [filteredInvoices, invoicesPerPage, currentPage]);

  // Get paginated invoices
  const getPaginatedInvoices = () => {
    const startIndex = (currentPage - 1) * invoicesPerPage;
    const endIndex = startIndex + invoicesPerPage;
    return filteredInvoices.slice(startIndex, endIndex);
  };

  // Fetch exchange rates
  const fetchExchangeRates = async () => {
    try {
      setExchangeRatesLoading(true);
      const response = await fetch(
        "https://api.exchangerate-api.com/v4/latest/INR"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch exchange rates");
      }

      const data = await response.json();
      setExchangeRates(data.rates);
    } catch (error) {
      console.error("Error fetching exchange rates:", error);
      // Fallback rates if API fails
      setExchangeRates({
        USD: 0.012,
        EUR: 0.011,
        GBP: 0.0095,
        AED: 0.044,
        CAD: 0.016,
        AUD: 0.018,
        JPY: 1.8,
        SGD: 0.016,
        SAR: 0.045,
        QAR: 0.044,
      });
    } finally {
      setExchangeRatesLoading(false);
    }
  };

  // Convert any currency to INR
  const convertToINR = (amount, currency) => {
    if (!amount || isNaN(amount)) return 0;
    if (currency === "INR") return parseFloat(amount);

    const rate = exchangeRates?.[currency];
    if (rate) {
      const converted = parseFloat(amount) / rate;
      return converted;
    }

    console.warn(
      `No exchange rate found for ${currency}, using original amount`
    );
    return parseFloat(amount);
  };

  const generateProfitsReport = async () => {
    try {
      setReportLoading(true);

      // Prepare invoices data with converted amounts
      const invoicesData = filteredInvoices.map((invoice) => ({
        ...invoice,
        totalINR: convertToINR(invoice.total, invoice.currency),
      }));

      // Prepare spending data with converted amounts
      const spendingData = filteredSpending.map((spending) => ({
        ...spending,
        amountINR: convertToINR(spending.amount, spending.currency),
      }));

      // Prepare data for the report
      const reportData = {
        invoices: invoicesData,
        customSpending: spendingData,
        summary: {
          totalInvoices: filteredInvoices.length,
          totalProfit: filteredInvoices.reduce(
            (sum, inv) => sum + (Number(inv.profit) || 0),
            0
          ),
          totalLoss: filteredInvoices.reduce(
            (sum, inv) => sum + (Number(inv.loss) || 0),
            0
          ),
          totalSpending: spendingData.reduce(
            (sum, spending) => sum + spending.amountINR,
            0
          ),
          netProfit:
            filteredInvoices.reduce(
              (sum, inv) =>
                sum + (Number(inv.profit) || 0) - (Number(inv.loss) || 0),
              0
            ) -
            spendingData.reduce((sum, spending) => sum + spending.amountINR, 0),
          invoiceProfitLoss: {
            profitInvoices: filteredInvoices.filter(
              (inv) => (Number(inv.profit) || 0) > 0
            ).length,
            lossInvoices: filteredInvoices.filter(
              (inv) => (Number(inv.loss) || 0) > 0
            ).length,
            neutralInvoices: filteredInvoices.filter(
              (inv) =>
                (Number(inv.profit) || 0) === 0 && (Number(inv.loss) || 0) === 0
            ).length,
          },
        },
        // Send both time periods for invoices and spending
        filters: {
          invoiceTimePeriod: timePeriod,
          spendingTimePeriod: spendingTimePeriod,
          searchTerm: searchTerm,
          spendingSearchTerm: spendingSearchTerm,
          dateRange:
            timePeriod === "custom" && customStartDate && customEndDate
              ? {
                  from: customStartDate,
                  to: customEndDate,
                }
              : {},
        },
        exchangeRates: exchangeRates,
      };

      // Generate report PDF
      const response = await fetch("/api/reports/profits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reportData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to generate report: ${errorText}`);
      }

      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      // Generate filename with current date
      const today = new Date();
      const dateStr = today.toISOString().split("T")[0];
      const fileName = `profits-losses-spending-report-${dateStr}.pdf`;

      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating report:", error);
      alert("Failed to generate report. Please try again.");
    } finally {
      setReportLoading(false);
    }
  };

  // Fetch invoices
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/invoices/profits");
      const data = await response.json();
      setInvoices(data);
      applyTimePeriodFilter(data, timePeriod);
    } catch (error) {
      alert("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  // Fetch custom spending
  const fetchCustomSpending = async () => {
    try {
      setSpendingLoading(true);
      const response = await fetch("/api/custom-spending");
      const data = await response.json();
      setCustomSpending(data);
      applySpendingTimePeriodFilter(data, spendingTimePeriod);
    } catch (error) {
      console.error("Failed to load custom spending:", error);
    } finally {
      setSpendingLoading(false);
    }
  };

  // Apply time period filter for invoices
  const applyTimePeriodFilter = (invoicesList, period) => {
    if (period === "all_time") {
      setFilteredInvoices(invoicesList);
      return;
    }

    const { startDate, endDate } = getDateRange(period);
    if (!startDate || !endDate) {
      setFilteredInvoices(invoicesList);
      return;
    }

    const filtered = invoicesList.filter((invoice) => {
      const invoiceDate = new Date(invoice.date);
      return invoiceDate >= startDate && invoiceDate <= endDate;
    });

    setFilteredInvoices(filtered);
  };

  // Apply time period filter for spending
  const applySpendingTimePeriodFilter = (spendingList, period) => {
    if (period === "all_time") {
      setFilteredSpending(spendingList);
      return;
    }

    const { startDate, endDate } = getDateRange(period);
    if (!startDate || !endDate) {
      setFilteredSpending(spendingList);
      return;
    }

    const filtered = spendingList.filter((spending) => {
      const spendingDate = new Date(spending.date);
      return spendingDate >= startDate && spendingDate <= endDate;
    });

    setFilteredSpending(filtered);
  };

  // Helper function to get date range
  const getDateRange = (period) => {
    const now = new Date();
    let startDate = null;
    let endDate = null;

    switch (period) {
      case "today":
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "yesterday":
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "this_week":
        startDate = new Date(now);
        startDate.setDate(
          now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)
        );
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "last_week":
        startDate = new Date(now);
        startDate.setDate(now.getDate() - now.getDay() - 6);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "this_month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "last_6_months":
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 6);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "this_year":
        startDate = new Date(now.getFullYear(), 0, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), 11, 31);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "last_year":
        startDate = new Date(now.getFullYear() - 1, 0, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(now.getFullYear() - 1, 11, 31);
        endDate.setHours(23, 59, 59, 999);
        break;

      case "custom":
        if (customStartDate && customEndDate) {
          startDate = new Date(customStartDate);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(customEndDate);
          endDate.setHours(23, 59, 59, 999);
        }
        break;
    }

    return { startDate, endDate };
  };

  // Handle time period change for invoices
  const handleTimePeriodChange = (period) => {
    setTimePeriod(period);
    setCurrentPage(1); // Reset to first page when filter changes
    applyTimePeriodFilter(invoices, period);
  };

  // Handle time period change for spending
  const handleSpendingTimePeriodChange = (period) => {
    setSpendingTimePeriod(period);
    applySpendingTimePeriodFilter(customSpending, period);
  };

  // Handle custom spending actions
  const handleAddSpending = () => {
    setEditingSpending(null);
    setSpendingForm({
      description: "",
      amount: "",
      currency: "INR",
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "cash",
      notes: "",
      vendor: "",
      isRecurring: false,
      recurrencePeriod: "",
    });
    setShowSpendingModal(true);
  };

  const handleEditSpending = (spending) => {
    setEditingSpending(spending);
    setSpendingForm({
      description: spending.description,
      amount: spending.amount.toString(),
      currency: spending.currency,
      date: new Date(spending.date).toISOString().split("T")[0],
      paymentMethod: spending.paymentMethod,
      notes: spending.notes || "",
      vendor: spending.vendor || "",
      isRecurring: spending.isRecurring || false,
      recurrencePeriod: spending.recurrencePeriod || "",
    });
    setShowSpendingModal(true);
  };

  const handleDeleteSpending = async (id) => {
    if (!confirm("Are you sure you want to delete this spending entry?")) {
      return;
    }

    try {
      const response = await fetch(`/api/custom-spending?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete spending entry");
      }

      // Update local state immediately
      const updatedSpending = customSpending.filter((item) => item._id !== id);
      setCustomSpending(updatedSpending);
      // Apply filters to filtered spending as well
      applySpendingTimePeriodFilter(updatedSpending, spendingTimePeriod);

      alert("Spending entry deleted successfully");
    } catch (error) {
      alert("Failed to delete spending entry");
    }
  };

  const handleSaveSpending = async () => {
    if (!spendingForm.description.trim()) {
      alert("Please enter a description");
      return;
    }

    if (
      !spendingForm.amount ||
      isNaN(spendingForm.amount) ||
      parseFloat(spendingForm.amount) <= 0
    ) {
      alert("Please enter a valid amount");
      return;
    }

    try {
      const method = editingSpending ? "PUT" : "POST";
      const url = "/api/custom-spending";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingSpending && { id: editingSpending._id }),
          description: spendingForm.description,
          amount: parseFloat(spendingForm.amount),
          currency: spendingForm.currency,
          date: spendingForm.date,
          paymentMethod: spendingForm.paymentMethod,
          notes: spendingForm.notes,
          vendor: spendingForm.vendor,
          isRecurring: spendingForm.isRecurring,
          recurrencePeriod: spendingForm.recurrencePeriod,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save spending entry");
      }

      // Update local state immediately without refreshing page
      if (editingSpending) {
        const updatedSpending = customSpending.map((item) =>
          item._id === editingSpending._id ? result.data : item
        );
        setCustomSpending(updatedSpending);
        // Apply filters to updated data
        applySpendingTimePeriodFilter(updatedSpending, spendingTimePeriod);
      } else {
        const updatedSpending = [result.data, ...customSpending];
        setCustomSpending(updatedSpending);
        // Apply filters to updated data
        applySpendingTimePeriodFilter(updatedSpending, spendingTimePeriod);
      }

      setShowSpendingModal(false);
      alert(
        editingSpending ? "Spending entry updated!" : "Spending entry added!"
      );
    } catch (error) {
      alert(error.message || "Failed to save spending entry");
    }
  };

  useEffect(() => {
    fetchExchangeRates();
    fetchInvoices();
    fetchCustomSpending();
  }, []);

  // Apply filters when search term changes
  useEffect(() => {
    let filtered = [...invoices];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (invoice) =>
          invoice.invoiceNumber.toLowerCase().includes(term) ||
          invoice.customerName.toLowerCase().includes(term) ||
          invoice.profit?.toString().includes(term) ||
          invoice.loss?.toString().includes(term)
      );
    }

    setCurrentPage(1); // Reset to first page when search changes
    applyTimePeriodFilter(filtered, timePeriod);
  }, [searchTerm]);

  // Apply filters when spending search term changes
  useEffect(() => {
    let filtered = [...customSpending];

    if (spendingSearchTerm) {
      const term = spendingSearchTerm.toLowerCase();
      filtered = filtered.filter(
        (spending) =>
          spending.description.toLowerCase().includes(term) ||
          spending.vendor.toLowerCase().includes(term) ||
          spending.notes.toLowerCase().includes(term)
      );
    }

    applySpendingTimePeriodFilter(filtered, spendingTimePeriod);
  }, [spendingSearchTerm, customSpending, spendingTimePeriod]);

  const openProfitLossModal = (invoice) => {
    setSelectedInvoice(invoice);
    const profit = Number(invoice.profit) || 0;
    const loss = Number(invoice.loss) || 0;

    if (loss > 0) {
      setIsLoss(true);
      setLossAmount(loss.toString());
      setProfitAmount("");
    } else {
      setIsLoss(false);
      setProfitAmount(profit.toString());
      setLossAmount("");
    }
    setShowModal(true);
  };

  const updateProfitLoss = async () => {
    let amount = 0;
    let fieldToUpdate = {};

    if (isLoss) {
      if (!lossAmount) {
        alert("Please enter loss amount");
        return;
      }
      const lossNumber = parseFloat(lossAmount);
      if (isNaN(lossNumber) || lossNumber < 0) {
        alert("Enter a valid positive number for loss");
        return;
      }
      amount = lossNumber;
      fieldToUpdate = { loss: amount, profit: 0 };
    } else {
      if (!profitAmount) {
        alert("Please enter profit amount");
        return;
      }
      const profitNumber = parseFloat(profitAmount);
      if (isNaN(profitNumber) || profitNumber < 0) {
        alert("Enter a valid positive number for profit");
        return;
      }
      amount = profitNumber;
      fieldToUpdate = { profit: amount, loss: 0 };
    }

    try {
      console.log("Sending update request:", {
        invoiceId: selectedInvoice._id,
        ...fieldToUpdate,
      });

      const response = await fetch(`/api/invoices/profits`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: selectedInvoice._id,
          ...fieldToUpdate,
        }),
      });

      const result = await response.json();
      console.log("Update response:", result);

      if (!response.ok) {
        throw new Error(result.message || "Failed to update");
      }

      // Update local state immediately
      const updatedInvoices = invoices.map((inv) =>
        inv._id === selectedInvoice._id ? { ...inv, ...fieldToUpdate } : inv
      );
      setInvoices(updatedInvoices);

      // Apply filters to updated data
      applyTimePeriodFilter(updatedInvoices, timePeriod);

      alert(
        isLoss ? "Loss updated successfully!" : "Profit updated successfully!"
      );
      setShowModal(false);
    } catch (error) {
      console.error("Update error:", error);
      alert(`Failed to update ${isLoss ? "loss" : "profit"}: ${error.message}`);
    }
  };

  // Calculate statistics
  const totalProfit = filteredInvoices.reduce(
    (sum, inv) => sum + (Number(inv.profit) || 0),
    0
  );
  const totalLoss = filteredInvoices.reduce(
    (sum, inv) => sum + (Number(inv.loss) || 0),
    0
  );
  const totalSpending = filteredSpending.reduce(
    (sum, spending) => sum + convertToINR(spending.amount, spending.currency),
    0
  );
  const netProfit = totalProfit - totalLoss - totalSpending;
  const invoicesWithProfit = filteredInvoices.filter(
    (inv) => (Number(inv.profit) || 0) > 0
  ).length;
  const invoicesWithLoss = filteredInvoices.filter(
    (inv) => (Number(inv.loss) || 0) > 0
  ).length;

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return "₹0";
    return `₹${Number(amount).toLocaleString("en-IN")}`;
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2">Profit & Loss Tracking</h1>
      <p className="text-gray-600 mb-6">Track profits, losses, and expenses</p>

      <div className="mb-6 flex">
        <Button variant="plain"
          onClick={generateProfitsReport}
          disabled={
            reportLoading ||
            (filteredInvoices.length === 0 && filteredSpending.length === 0) ||
            exchangeRatesLoading
          }
          className="px-6 py-3 bg-purple-600 text-white rounded-md text-sm font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          {reportLoading
            ? "Generating Report..."
            : "Download Full Report (PDF)"}
        </Button>
      </div>

      {/* Exchange Rates Status */}
      {exchangeRatesLoading && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-md text-sm">
          Loading exchange rates...
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-500" />
            <h3 className="text-sm font-medium text-gray-500">Total Profit</h3>
          </div>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {formatCurrency(totalProfit)}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            From {invoicesWithProfit} invoices
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-red-500" />
            <h3 className="text-sm font-medium text-gray-500">Total Loss</h3>
          </div>
          <p className="text-3xl font-bold text-red-600 mt-2">
            {formatCurrency(totalLoss)}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            From {invoicesWithLoss} invoices
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-orange-500" />
            <h3 className="text-sm font-medium text-gray-500">
              Total Spending
            </h3>
          </div>
          <p className="text-3xl font-bold text-orange-600 mt-2">
            {formatCurrency(totalSpending)}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            From {filteredSpending.length} entries
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <h3 className="text-sm font-medium text-gray-500">Net Result</h3>
          <p
            className={`text-3xl font-bold mt-2 ${
              netProfit >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {netProfit >= 0 ? "₹" : "-₹"}
            {Math.abs(netProfit).toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-gray-500 mt-2">Profit - Loss - Spending</p>
        </div>
      </div>

      {/* Invoices Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Invoices</h2>
          <Button variant="plain"
            onClick={() => {
              fetchExchangeRates();
              fetchInvoices();
              fetchCustomSpending();
            }}
            disabled={exchangeRatesLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
          >
            <span>Refresh All</span>
          </Button>
        </div>

        {/* Invoices Search and Filter */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow border">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search invoices..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="relative">
              <Button variant="plain"
                ref={buttonRef}
                onClick={() => setShowDateFilter(!showDateFilter)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                <Calendar className="h-4 w-4" />
                {timePeriods.find((tp) => tp.value === timePeriod)?.label ||
                  "Select Period"}
              </Button>

              {showDateFilter && (
                <div
                  ref={dropdownRef}
                  className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border z-50 p-4"
                >
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Select Time Period
                    </h4>
                    {timePeriods.map((period) => (
                      <Button variant="plain"
                        key={period.value}
                        onClick={() => {
                          if (period.value === "custom") {
                            handleTimePeriodChange("custom");
                          } else {
                            handleTimePeriodChange(period.value);
                            setShowDateFilter(false);
                          }
                        }}
                        className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                          timePeriod === period.value
                            ? "bg-blue-50 text-blue-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {period.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Invoices Table */}
        <div className="bg-white rounded-lg shadow border overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              Loading invoices...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {invoices.length === 0
                ? "No invoices found"
                : "No invoices match your filters"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Invoice #
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Total (INR)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Profit/Loss (INR)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {getPaginatedInvoices().map((invoice) => {
                    const profit = Number(invoice.profit) || 0;
                    const loss = Number(invoice.loss) || 0;
                    const totalINR = convertToINR(
                      invoice.total,
                      invoice.currency
                    );
                    const hasProfit = profit > 0;
                    const hasLoss = loss > 0;

                    return (
                      <tr key={invoice._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(invoice.date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {invoice.invoiceNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {invoice.customerName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {totalINR.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {hasProfit ? (
                            <div className="flex items-center gap-1">
                              <TrendingUp className="h-4 w-4 text-green-500" />
                              <span className="font-medium text-green-600">
                                +{profit.toLocaleString("en-IN")}
                              </span>
                            </div>
                          ) : hasLoss ? (
                            <div className="flex items-center gap-1">
                              <TrendingDown className="h-4 w-4 text-red-500" />
                              <span className="font-medium text-red-600">
                                -{loss.toLocaleString("en-IN")}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <Button variant="plain"
                            onClick={() => openProfitLossModal(invoice)}
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                          >
                            {hasProfit || hasLoss ? "Edit" : "Add"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredInvoices.length > 0 && (
          <div className="mt-6 flex justify-center items-center space-x-4">
            <Button variant="plain"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </Button>
            
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">
                Page <span className="font-medium">{currentPage}</span> of{" "}
                <span className="font-medium">{totalPages}</span>
              </span>
              <span className="text-sm text-gray-500">
                ({filteredInvoices.length} total invoices)
              </span>
            </div>
            
            <Button variant="plain"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Custom Spending Section */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Custom Expenses</h2>
          <Button variant="plain"
            onClick={handleAddSpending}
            className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>

        {/* Spending Search and Filter */}
        <div className="mb-6 bg-white p-4 rounded-lg shadow border">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search expenses..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  value={spendingSearchTerm}
                  onChange={(e) => setSpendingSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="relative">
              <Button variant="plain"
                ref={spendingButtonRef}
                onClick={() =>
                  setShowSpendingDateFilter(!showSpendingDateFilter)
                }
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                <Calendar className="h-4 w-4" />
                {timePeriods.find((tp) => tp.value === spendingTimePeriod)
                  ?.label || "Select Period"}
              </Button>

              {showSpendingDateFilter && (
                <div
                  ref={spendingDropdownRef}
                  className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border z-50 p-4"
                >
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Select Time Period
                    </h4>
                    {timePeriods.map((period) => (
                      <Button variant="plain"
                        key={period.value}
                        onClick={() => {
                          if (period.value === "custom") {
                            handleSpendingTimePeriodChange("custom");
                          } else {
                            handleSpendingTimePeriodChange(period.value);
                            setShowSpendingDateFilter(false);
                          }
                        }}
                        className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                          spendingTimePeriod === period.value
                            ? "bg-blue-50 text-blue-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {period.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Spending Table */}
        <div className="bg-white rounded-lg shadow border overflow-hidden">
          {spendingLoading ? (
            <div className="p-8 text-center text-gray-500">
              Loading expense entries...
            </div>
          ) : filteredSpending.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {customSpending.length === 0
                ? "No expense entries found"
                : "No expense entries match your filters"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Amount (INR)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Payment Method
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredSpending.map((spending) => {
                    const amountINR = convertToINR(
                      spending.amount,
                      spending.currency
                    );
                    return (
                      <tr key={spending._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(spending.date)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <div>
                            <div className="font-medium">
                              {spending.description}
                            </div>
                            {spending.notes && (
                              <div className="text-xs text-gray-500 mt-1">
                                {spending.notes}
                              </div>
                            )}
                            {spending.isRecurring && (
                              <div className="text-xs text-blue-600 mt-1">
                                ↻ Recurring
                                {spending.recurrencePeriod &&
                                  ` (${spending.recurrencePeriod})`}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {spending.vendor || "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="font-medium text-red-600">
                            -
                            {amountINR.toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          {spending.currency !== "INR" && (
                            <div className="text-xs text-gray-500">
                              {spending.amount} {spending.currency}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="capitalize">
                            {spending.paymentMethod.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex gap-2">
                            <Button variant="plain"
                              onClick={() => handleEditSpending(spending)}
                              className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 flex items-center gap-1"
                            >
                              <Edit className="h-3 w-3" />
                              Edit
                            </Button>
                            <Button variant="plain"
                              onClick={() => handleDeleteSpending(spending._id)}
                              className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 flex items-center gap-1"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Profit/Loss Modal */}
      {showModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">
                {isLoss ? "Edit Loss" : "Edit Profit"} (INR)
              </h3>

              <div className="mb-6">
                <div className="text-sm text-gray-600 mb-4">
                  <div>
                    <span className="font-medium">Invoice:</span>{" "}
                    {selectedInvoice.invoiceNumber}
                  </div>
                  <div>
                    <span className="font-medium">Customer:</span>{" "}
                    {selectedInvoice.customerName}
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex border border-gray-300 rounded-md overflow-hidden">
                    <Button variant="plain"
                      onClick={() => setIsLoss(false)}
                      className={`flex-1 py-2 text-sm font-medium ${
                        !isLoss
                          ? "bg-green-100 text-green-700 border-green-300"
                          : "bg-gray-50 text-gray-700"
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Profit
                      </div>
                    </Button>
                    <Button variant="plain"
                      onClick={() => setIsLoss(true)}
                      className={`flex-1 py-2 text-sm font-medium ${
                        isLoss
                          ? "bg-red-100 text-red-700 border-red-300"
                          : "bg-gray-50 text-gray-700"
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <TrendingDown className="h-4 w-4" />
                        Loss
                      </div>
                    </Button>
                  </div>
                </div>

                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {isLoss ? "Loss Amount" : "Profit Amount"} (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600">
                    ₹
                  </span>
                  <Input
                    type="number"
                    placeholder={`Enter ${isLoss ? "loss" : "profit"} amount`}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={isLoss ? lossAmount : profitAmount}
                    onChange={(e) =>
                      isLoss
                        ? setLossAmount(e.target.value)
                        : setProfitAmount(e.target.value)
                    }
                    step="0.01"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <Button variant="plain"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  Cancel
                </Button>
                <Button variant="plain"
                  onClick={updateProfitLoss}
                  className={`px-4 py-2 text-sm text-white rounded-md hover:opacity-90 ${
                    isLoss
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {isLoss ? "Update Loss" : "Update Profit"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Spending Modal */}
      {showSpendingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">
                  {editingSpending ? "Edit Expense" : "Add New Expense"}
                </h3>
                <Button variant="plain"
                  onClick={() => setShowSpendingModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <Input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={spendingForm.description}
                    onChange={(e) =>
                      setSpendingForm({
                        ...spendingForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="e.g., Office rent, Software subscription"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amount *
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={spendingForm.amount}
                      onChange={(e) =>
                        setSpendingForm({
                          ...spendingForm,
                          amount: e.target.value,
                        })
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency
                    </label>
                    <NativeSelect
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={spendingForm.currency}
                      onChange={(e) =>
                        setSpendingForm({
                          ...spendingForm,
                          currency: e.target.value,
                        })
                      }
                    >
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="AED">AED</option>
                      <option value="CAD">CAD</option>
                      <option value="AUD">AUD</option>
                    </NativeSelect>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date
                  </label>
                  <Input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={spendingForm.date}
                    onChange={(e) =>
                      setSpendingForm({ ...spendingForm, date: e.target.value })
                    }
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <NativeSelect
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={spendingForm.paymentMethod}
                    onChange={(e) =>
                      setSpendingForm({
                        ...spendingForm,
                        paymentMethod: e.target.value,
                      })
                    }
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="card">Card</option>
                    <option value="cheque">Cheque</option>
                    <option value="other">Other</option>
                  </NativeSelect>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name/Vendor
                  </label>
                  <Input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={spendingForm.vendor}
                    onChange={(e) =>
                      setSpendingForm({
                        ...spendingForm,
                        vendor: e.target.value,
                      })
                    }
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <Textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    value={spendingForm.notes}
                    onChange={(e) =>
                      setSpendingForm({
                        ...spendingForm,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Additional notes..."
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isRecurring"
                    checked={spendingForm.isRecurring}
                    onChange={(e) =>
                      setSpendingForm({
                        ...spendingForm,
                        isRecurring: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-blue-600"
                  />
                  <label
                    htmlFor="isRecurring"
                    className="text-sm text-gray-700"
                  >
                    Recurring expense
                  </label>
                </div>

                {spendingForm.isRecurring && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Recurrence Period
                    </label>
                    <NativeSelect
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={spendingForm.recurrencePeriod}
                      onChange={(e) =>
                        setSpendingForm({
                          ...spendingForm,
                          recurrencePeriod: e.target.value,
                        })
                      }
                    >
                      <option value="">Select period</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </NativeSelect>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <Button variant="plain"
                  onClick={() => setShowSpendingModal(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  Cancel
                </Button>
                <Button variant="plain"
                  onClick={handleSaveSpending}
                  className="px-4 py-2 text-sm text-white bg-green-600 rounded-md hover:bg-green-700 flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  {editingSpending ? "Update" : "Save"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}