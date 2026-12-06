"use client";
import React, { useState, useEffect } from "react";
import { Button, Input, NativeSelect, Textarea } from "@/components/ui";
import {
  FaPlus,
  FaTrash,
  FaSave,
  FaTimes,
  FaExclamationTriangle,
  FaDownload,
  FaEye,
  FaArrowLeft,
} from "react-icons/fa";
import { useRouter, useParams } from "next/navigation";
import { generateInvoicePDF } from "@/lib/pdfGenerator";

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "card", label: "Credit/Debit Card" },
  { value: "cheque", label: "Cheque" },
  { value: "online", label: "Online Payment" },
];

const EditInvoice = () => {
  const router = useRouter();
  const params = useParams();
  const invoiceId = params.id;

  // Form state - UPDATED WITH ALL FIELDS
  const [formData, setFormData] = useState({
    customerId: "",
    customerName: "",
    customerEmail: "",
    customerCountry: "India",
    customerPhoneCode: "+91",
    customerPhone: "",
    customerAddress: "",
    date: new Date().toISOString().split("T")[0],
    dueDate: "",
    status: "pending",
    paymentMethod: "cash",
    billingType: "non-gst",
    taxRate: 18,
    notes: "",
    includeQrCode: true,
    includeStamp: true,
    includeBanner: true,
    includeBankDetails: true, // ADD THIS
  });

  // payments recorded with the Pay button (view only here)
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [items, setItems] = useState([
    {
      type: "custom",
      description: "",
      quantity: 1,
      rate: 0,
      discount: 0,
      amount: 0,
      sacNumber: "", // ADD THIS
      paymentDate: "",
      paymentMethod: "",
      isPaid: false,
    },
  ]);

  const [currency, setCurrency] = useState("INR");
  const [customers, setCustomers] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Comprehensive currency list
  const currencies = [
    { code: "INR", name: "Indian Rupee", symbol: "₹" },
    { code: "USD", name: "US Dollar", symbol: "$" },
    { code: "EUR", name: "Euro", symbol: "€" },
    { code: "GBP", name: "British Pound", symbol: "£" },
    { code: "JPY", name: "Japanese Yen", symbol: "¥" },
    { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
    { code: "AUD", name: "Australian Dollar", symbol: "A$" },
    { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
    { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
    { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
    { code: "AED", name: "UAE Dirham", symbol: "AED" },
    { code: "SAR", name: "Saudi Riyal", symbol: "SAR" },
    { code: "QAR", name: "Qatari Riyal", symbol: "QR" },
    { code: "KRW", name: "South Korean Won", symbol: "₩" },
    { code: "THB", name: "Thai Baht", symbol: "฿" },
    { code: "MYR", name: "Malaysian Ringgit", symbol: "RM" },
    { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
    { code: "PHP", name: "Philippine Peso", symbol: "₱" },
    { code: "VND", name: "Vietnamese Dong", symbol: "₫" },
    { code: "BDT", name: "Bangladeshi Taka", symbol: "৳" },
    { code: "PKR", name: "Pakistani Rupee", symbol: "₨" },
    { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs" },
    { code: "NPR", name: "Nepalese Rupee", symbol: "Rs" },
    { code: "MMK", name: "Myanmar Kyat", symbol: "K" },
    { code: "BRL", name: "Brazilian Real", symbol: "R$" },
    { code: "RUB", name: "Russian Ruble", symbol: "₽" },
    { code: "ZAR", name: "South African Rand", symbol: "R" },
  ];

  // Country list with phone codes
  const countries = [
    { name: "India", code: "IN", phoneCode: "+91" },
    { name: "United States", code: "US", phoneCode: "+1" },
    { name: "United Kingdom", code: "GB", phoneCode: "+44" },
    { name: "Canada", code: "CA", phoneCode: "+1" },
    { name: "Australia", code: "AU", phoneCode: "+61" },
    { name: "Germany", code: "DE", phoneCode: "+49" },
    { name: "France", code: "FR", phoneCode: "+33" },
    { name: "Japan", code: "JP", phoneCode: "+81" },
    { name: "China", code: "CN", phoneCode: "+86" },
    { name: "Singapore", code: "SG", phoneCode: "+65" },
    { name: "United Arab Emirates", code: "AE", phoneCode: "+971" },
    { name: "Saudi Arabia", code: "SA", phoneCode: "+966" },
    { name: "Qatar", code: "QA", phoneCode: "+974" },
    { name: "Pakistan", code: "PK", phoneCode: "+92" },
    { name: "Bangladesh", code: "BD", phoneCode: "+880" },
    { name: "Sri Lanka", code: "LK", phoneCode: "+94" },
    { name: "Nepal", code: "NP", phoneCode: "+977" },
    { name: "Brazil", code: "BR", phoneCode: "+55" },
    { name: "Russia", code: "RU", phoneCode: "+7" },
    { name: "South Africa", code: "ZA", phoneCode: "+27" },
  ];

  // Fetch invoice data, customers, saved items, and company settings
  useEffect(() => {
    fetchInvoiceData();
    fetchCustomers();
    fetchSavedItems();
    fetchCompanySettings();
  }, [invoiceId]);

  // Auto-mark all items as paid when status changes to "paid"
  useEffect(() => {
    if (formData.status === "paid") {
      const updatedItems = items.map((item) => ({
        ...item,
        paymentDate: item.paymentDate || formData.date,
        paymentMethod: item.paymentMethod || formData.paymentMethod,
        isPaid: true,
      }));
      setItems(updatedItems);
    }
  }, [formData.status, formData.date, formData.paymentMethod]);

  // Update due date when status changes to pending
  useEffect(() => {
    if (formData.status === "pending" && !formData.dueDate) {
      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      setFormData((prev) => ({
        ...prev,
        dueDate,
      }));
    }
  }, [formData.status]);

  // Helper to check if payment fields should be shown
  // Helper to check if payment fields should be shown
  const shouldShowPaymentFields = (status) => {
    return status === "pending" || status === "partially_paid";
  };

  const fetchInvoiceData = async () => {
    try {
      setFetchLoading(true);
      const res = await fetch(`/api/invoices/${invoiceId}`);

      if (!res.ok) {
        throw new Error("Failed to fetch invoice data");
      }

      const invoice = await res.json();

      console.log("Fetched invoice data:", invoice); // Debug log

      // Helper function to parse MongoDB date format
      const parseMongoDate = (dateObj) => {
        if (!dateObj) return "";

        // Handle MongoDB extended JSON format
        if (dateObj.$date && dateObj.$date.$numberLong) {
          return new Date(parseInt(dateObj.$date.$numberLong))
            .toISOString()
            .split("T")[0];
        }
        // Handle regular date string or Date object
        if (typeof dateObj === "string" || dateObj instanceof Date) {
          return new Date(dateObj).toISOString().split("T")[0];
        }
        return "";
      };

      // Populate form with invoice data
      setFormData({
        customerId: invoice.customer?.$oid || invoice.customer || "",
        customerName: invoice.customerName || "",
        customerEmail: invoice.customer?.email || invoice.customerEmail || "",
        customerCountry: invoice.customerCountry || "India",
        customerPhoneCode: invoice.customerPhoneCode || "+91",
        customerPhone: invoice.customerPhone || "",
        customerAddress: invoice.customerAddress || "",
        date:
          parseMongoDate(invoice.date) ||
          new Date().toISOString().split("T")[0],
        dueDate: parseMongoDate(invoice.dueDate) || "",
        status: invoice.status || "pending",
        billingType: invoice.billingType || "non-gst",
        taxRate: invoice.taxRate || 18,
        paymentMethod: invoice.paymentMethod || "cash",
        notes: invoice.notes || "",
        includeQrCode:
          invoice.includeQrCode !== undefined ? invoice.includeQrCode : true,
        includeStamp:
          invoice.includeStamp !== undefined ? invoice.includeStamp : true,
        includeBanner:
          invoice.includeBanner !== undefined ? invoice.includeBanner : true,
        includeBankDetails:
          invoice.includeBankDetails !== undefined
            ? invoice.includeBankDetails
            : true, // ✅ ADD THIS
      });

      setCurrency(invoice.currency || "INR");

      // Populate items - FIXED MONGODB DATE FORMAT
      if (invoice.items && invoice.items.length > 0) {
        const populatedItems = invoice.items.map((item) => {
          let paymentDate = "";

          // Handle MongoDB date format for paymentDate
          if (item.paymentDate) {
            paymentDate = parseMongoDate(item.paymentDate);
          }

          return {
            type: "custom",
            id: item.id,
            description: item.description,
            sacNumber: item.sacNumber || "", // ADD THIS LINE
            quantity: item.quantity?.$numberInt || item.quantity || 1,
            rate: item.rate?.$numberInt || item.rate || 0,
            discount: item.discount?.$numberInt || item.discount || 0,
            amount: item.amount?.$numberInt || item.amount || 0,
            paymentDate: paymentDate,
            paymentMethod: item.paymentMethod || "",
            isPaid: item.isPaid || false,
          };
        });

        console.log("Populated items:", populatedItems); // Debug log
        setItems(populatedItems);
        setPaymentHistory(
          invoice.items.filter((i) => i.history?.length > 0)
        );
      }
    } catch (err) {
      console.error("Error fetching invoice:", err);
      setError("Failed to load invoice data. Please try again.");
    } finally {
      setFetchLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch("/api/customers");
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  };

  const fetchSavedItems = async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setSavedItems(data);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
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

  // Format address object to string
  const formatAddress = (address) => {
    if (!address) return "";
    if (typeof address === "string") return address;

    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.country) parts.push(address.country);
    if (address.pincode) parts.push(address.pincode);

    return parts.join(", ");
  };

  // Format company address for display
  const formatCompanyAddress = (address) => {
    if (!address) return "";
    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.pincode) parts.push(address.pincode);
    if (address.country && address.country !== "India")
      parts.push(address.country);
    return parts.join(", ");
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // If customer is selected from list, populate their details
    if (name === "customerId" && value) {
      const selectedCustomer = customers.find(
        (customer) => customer._id === value
      );
      if (selectedCustomer) {
        setFormData((prev) => ({
          ...prev,
          customerName: selectedCustomer.name || "",
          customerEmail: selectedCustomer.email || "",
          customerCountry: selectedCustomer.country || "India",
          customerPhoneCode: selectedCustomer.phoneCode || "+91",
          customerPhone: selectedCustomer.phone || "",
          customerAddress: formatAddress(selectedCustomer.address) || "",
        }));
      }
    }

    // Update phone code when country changes
    if (name === "customerCountry") {
      const selectedCountry = countries.find(
        (country) => country.name === value
      );
      if (selectedCountry) {
        setFormData((prev) => ({
          ...prev,
          customerPhoneCode: selectedCountry.phoneCode,
        }));
      }
    }
  };

  // Handle customer details input
  const handleCustomerDetailChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      customerId: "", // Clear selected customer when typing manually
    }));
  };

  // Handle item changes
  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];

    if (field === "type" && value === "saved") {
      // When switching to saved, preserve the description if it exists
      updatedItems[index] = {
        type: "saved",
        id: updatedItems[index].id,
        productId: "",
        description: updatedItems[index].description || "", // PRESERVE DESCRIPTION
        quantity: updatedItems[index].quantity || 1,
        rate: updatedItems[index].rate || 0,
        discount: updatedItems[index].discount || 0,
        amount: updatedItems[index].amount || 0,
        paymentDate: updatedItems[index].paymentDate || "",
        paymentMethod: updatedItems[index].paymentMethod || "",
        isPaid: updatedItems[index].isPaid || false,
      };
    } else if (field === "type" && value === "custom") {
      // When switching to custom, preserve the description if it exists
      updatedItems[index] = {
        type: "custom",
        id: updatedItems[index].id,
        description: updatedItems[index].description || "", // PRESERVE DESCRIPTION
        quantity: updatedItems[index].quantity || 1,
        rate: updatedItems[index].rate || 0,
        discount: updatedItems[index].discount || 0,
        amount: updatedItems[index].amount || 0,
        paymentDate: updatedItems[index].paymentDate || "",
        paymentMethod: updatedItems[index].paymentMethod || "",
        isPaid: updatedItems[index].isPaid || false,
      };
    } else if (field === "productId" && value) {
      const selectedItem = savedItems.find((item) => item._id === value);
      if (selectedItem) {
        updatedItems[index] = {
          ...updatedItems[index],
          productId: value,
          description: selectedItem.name,
          sacNumber: selectedItem.sacNumber || "", // ADD THIS
          rate: selectedItem.rate,
          discount: 0,
          amount: updatedItems[index].quantity * selectedItem.rate,
        };
      }
    } else if (field === "paymentDate" || field === "paymentMethod") {
      updatedItems[index][field] = value;

      // Auto-detect if item is paid (both payment date and method are filled)
      const hasPaymentDate =
        field === "paymentDate" ? value : updatedItems[index].paymentDate;
      const hasPaymentMethod =
        field === "paymentMethod" ? value : updatedItems[index].paymentMethod;

      updatedItems[index].isPaid = !!(hasPaymentDate && hasPaymentMethod);
    } else {
      updatedItems[index][field] =
        field === "quantity" || field === "rate" || field === "discount"
          ? parseFloat(value) || 0
          : value;

      // Calculate amount with discount (FLAT AMOUNT like Create page)
      if (field === "quantity" || field === "rate" || field === "discount") {
        const quantity = updatedItems[index].quantity;
        const rate = updatedItems[index].rate;
        const discount = updatedItems[index].discount || 0;
        // Now subtract flat discount amount instead of percentage
        updatedItems[index].amount = quantity * rate - discount;
      }
    }

    setItems(updatedItems);
  };

  // Add new item
  // Around line 350 - Update the addItem function
  const addItem = () => {
    setItems([
      ...items,
      {
        type: "custom",
        description: "",
        quantity: 1,
        rate: 0,
        discount: 0,
        amount: 0,
        sacNumber: "", // ADD THIS
        paymentDate: "",
        paymentMethod: "",
        isPaid: false,
      },
    ]);
  };

  // Remove item
  const removeItem = (index) => {
    if (items.length > 1) {
      const updatedItems = items.filter((_, i) => i !== index);
      setItems(updatedItems);
    }
  };

  // Calculate totals - FIXED GST PAYMENT TRACKING
  const calculateTotals = () => {
    // Calculate subtotal BEFORE discount
    const subtotalBeforeDiscount = items.reduce(
      (sum, item) => sum + item.quantity * item.rate,
      0
    );

    // Calculate total discount (flat amount)
    const totalDiscount = items.reduce(
      (sum, item) => sum + (item.discount || 0),
      0
    );

    // Apply discount to get final subtotal
    const subtotal = subtotalBeforeDiscount - totalDiscount;

    const taxAmount =
      formData.billingType === "gst" ? (subtotal * formData.taxRate) / 100 : 0;
    const total = subtotal + taxAmount;

    // Calculate paid amount from ITEMS ONLY (excluding GST)
    const paidAmountFromItems = items.reduce((sum, item) => {
      if (item.isPaid && item.paymentDate && item.paymentMethod) {
        return sum + (item.amount || 0);
      }
      return sum;
    }, 0);

    // When status is "paid", include GST in paid amount
    let paidAmount = paidAmountFromItems;
    let remainingAmount = total - paidAmount;

    // If status is "paid", mark everything as paid including GST
    if (formData.status === "paid") {
      paidAmount = total; // Include GST in paid amount
      remainingAmount = 0;
    }

    return {
      subtotalBeforeDiscount,
      totalDiscount,
      subtotal,
      taxAmount,
      total,
      paidAmount,
      remainingAmount,
    };
  };

  const {
    subtotal,
    totalDiscount,
    taxAmount,
    total,
    paidAmount,
    remainingAmount,
  } = calculateTotals();

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setLoading(true);
    setIsSubmitting(true);
    setError("");
    setSuccess("");

    // Validate customer
    if (!formData.customerName.trim()) {
      setError("Please enter a customer name");
      setLoading(false);
      return;
    }

    // Validate items
    const validItems = items.filter((item) => item.description.trim() !== "");
    if (validItems.length === 0) {
      setError("Please add at least one item to the invoice");
      setLoading(false);
      return;
    }

    // Validate due date for pending invoices
    if (formData.status === "pending" && !formData.dueDate) {
      setError("Due date is required for pending invoices");
      setLoading(false);
      return;
    }

    try {
      const invoiceData = {
        customer: formData.customerId || null,
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerCountry: formData.customerCountry,
        customerPhoneCode: formData.customerPhoneCode,
        customerPhone: formData.customerPhone,
        customerAddress: formData.customerAddress,
        date: formData.date,
        dueDate: formData.dueDate,
        currency: currency,
        status: formData.status,
        billingType: formData.billingType,
        taxRate:
          formData.billingType === "gst" ? parseFloat(formData.taxRate) : 0,
        paymentMethod: formData.paymentMethod,
        items: validItems.map((item) => ({
          id: item.id, // keeps payments recorded against this service
          description: item.description,
          sacNumber: item.sacNumber || "", // ADD THIS
          quantity: parseFloat(item.quantity),
          rate: parseFloat(item.rate),
          discount: parseFloat(item.discount) || 0,
          amount: parseFloat(item.amount),
          paymentDate: item.paymentDate || null,
          paymentMethod: item.paymentMethod || "",
        })),
        subtotal: parseFloat(subtotal),
        taxAmount: parseFloat(taxAmount),
        total: parseFloat(total),
        notes: formData.notes,
        includeQrCode: formData.includeQrCode,
        includeStamp: formData.includeStamp,
        includeBanner: formData.includeBanner,
        includeBankDetails: formData.includeBankDetails, // ✅ ADD THIS
      };

      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invoiceData),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess("Invoice updated successfully!");

        // Redirect after 2 seconds
        setTimeout(() => {
          router.push("/dashboard/invoices");
        }, 2000);
      } else {
        setError(data.message || "Error updating invoice");
      }
    } catch (error) {
      console.error("Error updating invoice:", error);
      setError("Error updating invoice. Please try again.");
    } finally {
      setLoading(false);
      setIsSubmitting(false);
    }
  };

  // Generate PDF with company settings
  const handleGeneratePDF = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const validItems = items.filter((item) => item.description.trim() !== "");

    if (!companySettings) {
      setError("Company settings not loaded. Please try again.");
      return;
    }

    // First, update the invoice to ensure we have the latest data
    try {
      const invoiceData = {
        customer: formData.customerId || null,
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerCountry: formData.customerCountry,
        customerPhoneCode: formData.customerPhoneCode,
        customerPhone: formData.customerPhone,
        customerAddress: formData.customerAddress,
        date: formData.date,
        dueDate: formData.dueDate,
        currency: currency,
        status: formData.status,
        billingType: formData.billingType,
        taxRate:
          formData.billingType === "gst" ? parseFloat(formData.taxRate) : 0,
        paymentMethod: formData.paymentMethod,
        items: validItems.map((item) => ({
          id: item.id, // keeps payments recorded against this service
          description: item.description,
          sacNumber: item.sacNumber || "", // ADD THIS
          quantity: parseFloat(item.quantity),
          rate: parseFloat(item.rate),
          discount: parseFloat(item.discount) || 0,
          amount: parseFloat(item.amount),
          paymentDate: item.paymentDate || null,
          paymentMethod: item.paymentMethod || "",
        })),
        subtotal: parseFloat(subtotal),
        taxAmount: parseFloat(taxAmount),
        total: parseFloat(total),
        notes: formData.notes,
        includeQrCode: formData.includeQrCode,
        includeStamp: formData.includeStamp,
        includeBanner: formData.includeBanner,
        includeBankDetails: formData.includeBankDetails, // ✅ ADD THIS
      };

      // Update the invoice first
      const updateRes = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invoiceData),
      });

      if (!updateRes.ok) {
        throw new Error("Failed to update invoice before generating PDF");
      }

      // Now fetch the updated invoice to get the actual invoice data
      const invoiceRes = await fetch(`/api/invoices/${invoiceId}`);
      if (!invoiceRes.ok) {
        throw new Error("Failed to fetch updated invoice");
      }

      const updatedInvoice = await invoiceRes.json();

      // Generate PDF with the updated invoice data
      const pdfInvoiceData = {
        invoiceNumber: updatedInvoice.invoiceNumber,
        customerName: updatedInvoice.customerName,
        customerEmail: updatedInvoice.customerEmail,
        customerCountry: updatedInvoice.customerCountry,
        customerPhoneCode: updatedInvoice.customerPhoneCode,
        customerPhone: updatedInvoice.customerPhone,
        customerAddress: updatedInvoice.customerAddress,
        date: updatedInvoice.date,
        dueDate: updatedInvoice.dueDate,
        currency: updatedInvoice.currency,
        status: updatedInvoice.status,
        billingType: updatedInvoice.billingType,
        taxRate: updatedInvoice.taxRate,
        items: updatedInvoice.items,
        subtotal: updatedInvoice.subtotal,
        taxAmount: updatedInvoice.taxAmount,
        total: updatedInvoice.total,
        paidAmount: updatedInvoice.paidAmount || paidAmount,
        remainingAmount: updatedInvoice.remainingAmount || remainingAmount,
        notes: updatedInvoice.notes,
        includeQrCode: updatedInvoice.includeQrCode,
        includeStamp: updatedInvoice.includeStamp,
        includeBanner: updatedInvoice.includeBanner,
        includeBankDetails: updatedInvoice.includeBankDetails, // ✅ ADD THIS
      };

      await generateInvoicePDF(pdfInvoiceData, companySettings);
      setSuccess("Invoice updated and PDF downloaded successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      setError("Error generating PDF. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCurrencySymbol = (curr) => {
    const currencyObj = currencies.find((c) => c.code === curr);
    return currencyObj ? currencyObj.symbol : curr;
  };

  // Preview data for modal
  const previewData = {
    customerName: formData.customerName || "Customer Name",
    customerEmail: formData.customerEmail,
    customerCountry: formData.customerCountry,
    customerPhoneCode: formData.customerPhoneCode,
    customerPhone: formData.customerPhone,
    customerAddress: formData.customerAddress,
    date: formData.date,
    dueDate: formData.dueDate,
    status: formData.status,
    billingType: formData.billingType,
    taxRate: formData.taxRate,
    paymentMethod: formData.paymentMethod,
    items: items.filter((item) => item.description.trim() !== ""),
    subtotal,
    taxAmount,
    total,
    paidAmount,
    remainingAmount,
    notes: formData.notes,
    currency,
    includeQrCode: formData.includeQrCode,
    includeStamp: formData.includeStamp,
    includeBanner: formData.includeBanner,
    includeBankDetails: formData.includeBankDetails, // ✅ ADD THIS
  };

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading invoice data...</div>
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
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Invoice</h1>
            <p className="mt-2 text-sm text-gray-600">
              Update invoice details and items
            </p>
          </div>
        </div>
        <div className="mt-4 lg:mt-0 flex space-x-3">
          <Button variant="plain"
            onClick={() => setShowPreview(true)}
            disabled={!formData.customerName}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaEye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button variant="plain"
            onClick={() => router.push("/dashboard/invoices")}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <FaTimes className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-green-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <p className="ml-3 text-sm font-medium text-green-800">{success}</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <FaExclamationTriangle className="w-5 h-5 text-red-400 mr-3" />
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
      >
        {/* Customer Information */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Customer Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Saved Customers Dropdown */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select from Saved Customers
              </label>
              <NativeSelect
                name="customerId"
                value={formData.customerId}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a saved customer...</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name}{" "}
                    {customer.email ? `(${customer.email})` : ""}
                  </option>
                ))}
              </NativeSelect>
            </div>

            {/* Customer Details */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Name *
              </label>
              <Input
                type="text"
                name="customerName"
                value={formData.customerName}
                onChange={handleCustomerDetailChange}
                placeholder="Enter customer name..."
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <Input
                type="email"
                name="customerEmail"
                value={formData.customerEmail}
                onChange={handleCustomerDetailChange}
                placeholder="customer@example.com"
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Country
              </label>
              <NativeSelect
                name="customerCountry"
                value={formData.customerCountry}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {countries.map((country) => (
                  <option key={country.code} value={country.name}>
                    {country.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <div className="flex space-x-2">
                <NativeSelect
                  name="customerPhoneCode"
                  value={formData.customerPhoneCode}
                  onChange={handleInputChange}
                  className="w-24 border border-gray-300 rounded-lg px-3 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {countries.map((country) => (
                    <option key={country.code} value={country.phoneCode}>
                      {country.phoneCode}
                    </option>
                  ))}
                </NativeSelect>
                <Input
                  type="tel"
                  name="customerPhone"
                  value={formData.customerPhone}
                  onChange={handleCustomerDetailChange}
                  placeholder="7012345678"
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address
              </label>
              <Textarea
                name="customerAddress"
                value={formData.customerAddress}
                onChange={handleCustomerDetailChange}
                rows="3"
                placeholder="Enter customer address..."
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Invoice Details */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Invoice Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Invoice Date *
              </label>
              <Input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status *
              </label>
              <NativeSelect
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </NativeSelect>
            </div>

            {formData.status === "pending" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Due Date *
                </label>
                <Input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleInputChange}
                  required={formData.status === "pending"}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
            {formData.status === "paid" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method *
                </label>
                <NativeSelect
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleInputChange}
                  required={formData.status === "paid"}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="card">Credit/Debit Card</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </NativeSelect>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Billing Type *
              </label>
              <NativeSelect
                name="billingType"
                value={formData.billingType}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="non-gst">Non-GST</option>
                <option value="gst">GST</option>
              </NativeSelect>
            </div>
          </div>

          {formData.billingType === "gst" && (
            <div className="mt-4 max-w-xs">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GST Rate (%) *
              </label>
              <Input
                type="number"
                name="taxRate"
                value={formData.taxRate}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
        </div>

        {/* Items Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Items</h2>
            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency
                </label>
                <NativeSelect
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[150px]"
                >
                  {currencies.map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.symbol} - {curr.code} - {curr.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="grid grid-cols-12 gap-4 items-start p-4 border border-black/50 rounded-lg bg-gray-50"
              >
                {/* Item Type Selection */}
                <div className="col-span-12 mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Item Type
                  </label>
                  <div className="flex space-x-6">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name={`itemType-${index}`}
                        value="saved"
                        checked={item.type === "saved"}
                        onChange={(e) =>
                          handleItemChange(index, "type", e.target.value)
                        }
                        className="mr-2 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium">
                        Select from Products
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name={`itemType-${index}`}
                        value="custom"
                        checked={item.type === "custom"}
                        onChange={(e) =>
                          handleItemChange(index, "type", e.target.value)
                        }
                        className="mr-2 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium">Custom Item</span>
                    </label>
                  </div>
                </div>

                {/* First Line: Description, Qty, Rate, Discount, Amount */}
                <div className="col-span-12 grid grid-cols-12 gap-4 items-start">
                  {item.type === "saved" ? (
                    <>
                      <div className="col-span-12 md:col-span-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select Product
                        </label>
                        <NativeSelect
                          value={item.productId || ""}
                          onChange={(e) =>
                            handleItemChange(index, "productId", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Choose a product...</option>
                          {savedItems.map((product) => (
                            <option key={product._id} value={product._id}>
                              {product.name} -{" "}
                              {getCurrencySymbol(product.currency)}
                              {product.rate}
                            </option>
                          ))}
                        </NativeSelect>
                      </div>
                      <div className="col-span-12 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          SAC Number
                        </label>
                        <Input
                          type="text"
                          placeholder="SAC Number"
                          value={item.sacNumber || ""}
                          onChange={(e) =>
                            handleItemChange(index, "sacNumber", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Quantity
                        </label>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, "quantity", e.target.value)
                          }
                          min="1"
                          step="1"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rate
                        </label>
                        <Input
                          type="number"
                          value={item.rate}
                          onChange={(e) =>
                            handleItemChange(index, "rate", e.target.value)
                          }
                          min="0"
                          step="0.01"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Discount
                        </label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={item.discount || 0}
                          onChange={(e) =>
                            handleItemChange(index, "discount", e.target.value)
                          }
                          min="0"
                          step="0.01"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="col-span-12 md:col-span-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description
                        </label>
                        <Input
                          type="text"
                          placeholder="Item description"
                          value={item.description}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-12 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          SAC Number (Optional)
                        </label>
                        <Input
                          type="text"
                          placeholder="e.g., 998311"
                          value={item.sacNumber || ""}
                          onChange={(e) =>
                            handleItemChange(index, "sacNumber", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Quantity
                        </label>
                        <Input
                          type="number"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, "quantity", e.target.value)
                          }
                          min="1"
                          step="1"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rate
                        </label>
                        <Input
                          type="number"
                          placeholder="Rate"
                          value={item.rate}
                          onChange={(e) =>
                            handleItemChange(index, "rate", e.target.value)
                          }
                          min="0"
                          step="0.01"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Discount
                        </label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={item.discount || 0}
                          onChange={(e) =>
                            handleItemChange(index, "discount", e.target.value)
                          }
                          min="0"
                          step="0.01"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </>
                  )}

                  <div className="col-span-12 md:col-span-2 flex items-center justify-between">
                    <span className="font-semibold text-lg text-gray-900">
                      {getCurrencySymbol(currency)}
                      {item.amount.toFixed(2)}
                    </span>
                    {items.length > 1 && (
                      <Button variant="plain"
                        type="button"
                        onClick={() => removeItem(index)}
                        className="ml-3 text-red-600 hover:text-red-800 transition-colors"
                      >
                        <FaTrash className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Second Line: Payment Date and Payment Method - Only show if not fully paid */}
                {shouldShowPaymentFields(formData.status) && (
                  <div className="col-span-12 grid grid-cols-12 gap-4 items-start pt-4 border-gray-200">
                    <div className="col-span-12 md:col-span-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Payment Date
                      </label>
                      <Input
                        type="date"
                        value={item.paymentDate || ""}
                        onChange={(e) =>
                          handleItemChange(index, "paymentDate", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="col-span-12 md:col-span-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Payment Method
                      </label>
                      <NativeSelect
                        value={item.paymentMethod || ""}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "paymentMethod",
                            e.target.value
                          )
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select payment method</option>
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="card">Credit/Debit Card</option>
                        <option value="cheque">Cheque</option>
                        <option value="other">Other</option>
                      </NativeSelect>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* ADD ITEM BUTTON */}
            <div className="flex justify-center pt-4">
              <Button variant="plain"
                type="button"
                onClick={addItem}
                className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <FaPlus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </div>
          </div>
        </div>

        {/* Status Message */}
        <div
          className={`p-4 text-center rounded-lg border ${
            formData.status === "paid"
              ? "bg-green-50 border-green-200 text-green-700"
              : formData.status === "partially_paid"
              ? "bg-orange-50 border-orange-200 text-orange-700"
              : "bg-yellow-50 border-yellow-200 text-yellow-700"
          }`}
        >
          <p className="text-sm font-medium">
            {formData.status === "paid"
              ? "✓ Invoice is fully paid. Payment tracking fields are hidden."
              : formData.status === "partially_paid"
              ? "Invoice is partially paid. You can add payment details for remaining items."
              : "Invoice is pending. You can add payment details for each item."}
          </p>
        </div>

        {/* Totals Section */}
        <div className="p-6 border-b border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Payment history (view only) */}
          <div>
            {paymentHistory.length > 0 && (
              <>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Payment History
                </h3>
                <div className="space-y-5">
                  {paymentHistory.map((it) => (
                    <div key={it.id}>
                      <div className="font-medium text-gray-800 mb-1">
                        {it.description}
                      </div>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-100 text-gray-600">
                            <th className="text-left px-2 py-1 w-8">#</th>
                            <th className="text-left px-2 py-1">Date</th>
                            <th className="text-left px-2 py-1">Type</th>
                            <th className="text-right px-2 py-1">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {it.history.map((h, n) => (
                            <tr key={h.id ?? `a${n}`} className="border-b">
                              <td className="px-2 py-1">{n + 1}</td>
                              <td className="px-2 py-1">
                                {h.date
                                  ? new Date(h.date).toLocaleDateString("en-IN")
                                  : "-"}
                              </td>
                              <td className="px-2 py-1 capitalize">
                                {(h.method || "-").replace("_", " ")}
                              </td>
                              <td className="px-2 py-1 text-right">
                                {getCurrencySymbol(currency)}
                                {h.amount.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                          <tr className="font-semibold">
                            <td colSpan={3} className="px-2 py-1 text-right">
                              Total Paid:
                            </td>
                            <td className="px-2 py-1 text-right">
                              {getCurrencySymbol(currency)}
                              {it.paidAmount.toFixed(2)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="w-full space-y-3">
            <div className="flex justify-between text-lg">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-semibold">
                {getCurrencySymbol(currency)}
                {subtotal.toFixed(2)}
              </span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex justify-between text-lg text-red-600">
                <span className="text-gray-600">Discount:</span>
                <span className="font-semibold">
                  - {getCurrencySymbol(currency)}
                  {totalDiscount.toFixed(2)}
                </span>
              </div>
            )}

            {formData.billingType === "gst" && (
              <div className="flex justify-between text-lg">
                <span className="text-gray-600">
                  GST ({formData.taxRate}%):
                </span>
                <span className="font-semibold">
                  {getCurrencySymbol(currency)}
                  {taxAmount.toFixed(2)}
                </span>
              </div>
            )}

            {/* Show paid amount if any items are paid */}
            {paidAmount > 0 && (
              <>
                <div className="flex justify-between text-lg border-t pt-3">
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-semibold">
                    {getCurrencySymbol(currency)}
                    {total.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-lg text-green-600">
                  <span className="font-medium">Amount Paid:</span>
                  <span className="font-semibold">
                    - {getCurrencySymbol(currency)}
                    {paidAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-xl border-t pt-3">
                  <span className="font-bold text-gray-900">
                    Remaining Amount:
                  </span>
                  <span
                    className={`font-bold ${
                      remainingAmount === 0
                        ? "text-green-600"
                        : "text-orange-600"
                    }`}
                  >
                    {getCurrencySymbol(currency)}
                    {remainingAmount.toFixed(2)}
                    {remainingAmount === 0 && " ✓"}
                  </span>
                </div>

                {/* Show payment status */}
                <div className="text-center pt-2">
                  <span
                    className={`text-sm font-medium px-3 py-1 rounded-full ${
                      remainingAmount === 0
                        ? "bg-green-100 text-green-800"
                        : "bg-orange-100 text-orange-800"
                    }`}
                  >
                    {remainingAmount === 0 ? "Fully Paid" : "Partially Paid"}
                  </span>
                </div>
              </>
            )}

            {/* Original total display when no payments */}
            {paidAmount === 0 && (
              <div className="flex justify-between text-xl border-t pt-3">
                <span className="font-bold text-gray-900">Total:</span>
                <span className="font-bold text-blue-600">
                  {getCurrencySymbol(currency)}
                  {total.toFixed(2)}
                </span>
              </div>
            )}

          </div>
        </div>

        {/* Invoice Options */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Invoice Options
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* QR Code Option */}
            <div>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="includeQrCode"
                  checked={formData.includeQrCode}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      includeQrCode: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Include QR Code in PDF
                </span>
              </label>
              <p className="text-sm text-gray-500 mt-1 ml-7">
                Add payment QR code for easy scanning
              </p>
            </div>

            {/* Stamp Option */}
            <div>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="includeStamp"
                  checked={formData.includeStamp}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      includeStamp: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Include Authorized Stamp in PDF
                </span>
              </label>
              <p className="text-sm text-gray-500 mt-1 ml-7">
                Add an authorized stamp/signature to the invoice PDF
              </p>
            </div>

            {/* Banner Option */}
            <div>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="includeBanner"
                  checked={formData.includeBanner}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      includeBanner: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Include Company Banner in PDF
                </span>
              </label>
              <p className="text-sm text-gray-500 mt-1 ml-7">
                Add a professional banner at the top of the invoice
              </p>
            </div>

            {/* NEW: Bank Details Option */}
            <div>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="includeBankDetails"
                  checked={formData.includeBankDetails}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      includeBankDetails: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Include Bank Details in PDF
                </span>
              </label>
              <p className="text-sm text-gray-500 mt-1 ml-7">
                Add company bank details for bank transfers
              </p>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="p-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <Textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows="3"
              placeholder="Any additional notes or terms and conditions..."
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div className="flex justify-end space-x-4">
            <Button variant="plain"
              type="button"
              onClick={handleGeneratePDF}
              disabled={!formData.customerName || loading || isSubmitting}
              className="flex items-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              <FaDownload className="w-4 h-4 mr-2" />
              {loading ? "Updating & Downloading..." : "Update & Download PDF"}
            </Button>
            <Button variant="plain"
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </Button>
            <Button variant="plain"
              type="submit"
              disabled={loading || isSubmitting}
              className="flex items-center px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              <FaSave className="w-4 h-4 mr-2" />
              {loading || isSubmitting
                ? "Updating Invoice..."
                : "Update Invoice"}
            </Button>
          </div>
        </div>
      </form>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  Invoice Preview
                </h3>
                <div className="flex space-x-2">
                  <Button variant="plain"
                    onClick={() => setShowPreview(false)}
                    className="p-2 text-gray-400 hover:text-gray-600"
                  >
                    <FaTimes className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="bg-white p-8 border border-gray-300 rounded-lg">
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-gray-900">INVOICE</h2>
                  <p className="text-gray-600 mt-2">
                    #PREVIEW-{Date.now().toString().slice(-6)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3 text-lg">
                      From:
                    </h4>
                    <p className="text-gray-700 font-medium">
                      {companySettings?.companyName || "MD Consultancy"}
                    </p>
                    {companySettings?.email && (
                      <p className="text-gray-700">{companySettings.email}</p>
                    )}
                    {companySettings?.phone && (
                      <p className="text-gray-700">{companySettings.phone}</p>
                    )}
                    {companySettings?.address && (
                      <p className="text-gray-700 text-sm mt-1">
                        {formatCompanyAddress(companySettings.address)}
                      </p>
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3 text-lg">
                      To:
                    </h4>
                    <p className="text-gray-700 font-medium">
                      {previewData.customerName}
                    </p>
                    {previewData.customerEmail && (
                      <p className="text-gray-700">
                        {previewData.customerEmail}
                      </p>
                    )}
                    {previewData.customerPhone && (
                      <p className="text-gray-700">
                        {previewData.customerPhoneCode}{" "}
                        {previewData.customerPhone}
                      </p>
                    )}
                    {previewData.customerAddress && (
                      <p className="text-gray-700 text-sm mt-1">
                        {previewData.customerAddress}
                      </p>
                    )}
                    {previewData.customerCountry && (
                      <p className="text-gray-700 text-sm">
                        {previewData.customerCountry}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
                  <div>
                    <span className="font-medium text-gray-900">
                      Invoice Date:
                    </span>
                    <p className="text-gray-700">{previewData.date}</p>
                  </div>
                  {previewData.dueDate && (
                    <div>
                      <span className="font-medium text-gray-900">
                        Due Date:
                      </span>
                      <p className="text-gray-700">{previewData.dueDate}</p>
                    </div>
                  )}
                  <div>
                    <span className="font-medium text-gray-900">Status:</span>
                    <p
                      className={`font-medium ${
                        previewData.status === "paid"
                          ? "text-green-600"
                          : "text-orange-600"
                      }`}
                    >
                      {previewData.status.charAt(0).toUpperCase() +
                        previewData.status.slice(1)}
                    </p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Currency:</span>
                    <p className="text-gray-700">{previewData.currency}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">
                      Payment Method:
                    </span>
                    <p className="text-gray-700 capitalize">
                      {previewData.paymentMethod?.replace("_", " ") || "Cash"}
                    </p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">
                      PDF Options:
                    </span>
                    <p className="text-gray-700 text-sm">
                      QR Code: {previewData.includeQrCode ? "Yes" : "No"} |
                      Stamp: {previewData.includeStamp ? "Yes" : "No"} | Banner:{" "}
                      {previewData.includeBanner ? "Yes" : "No"} | Bank Details:{" "}
                      {previewData.includeBankDetails ? "Yes" : "No"}{" "}
                      {/* ADD THIS */}
                    </p>
                  </div>
                </div>

                {/* Updated table headers */}
                <div className="grid grid-cols-12 gap-2 text-sm font-semibold text-gray-900">
                  <div className="col-span-5">Description</div>
                  <div className="col-span-2">SAC Number</div> {/* ADD THIS */}
                  <div className="col-span-1 text-center">Qty</div>
                  <div className="col-span-2 text-right">Rate</div>
                  <div className="col-span-2 text-center">Payment Date</div>
                  <div className="col-span-2 text-right">Amount</div>
                </div>

                {/* Updated table rows */}
                {previewData.items.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-12 gap-2 py-3 text-sm border-b border-gray-100"
                  >
                    <div className="col-span-5 text-gray-700">
                      {item.description}
                    </div>
                    <div className="col-span-2 text-gray-700 text-sm">
                      {" "}
                      {/* ADD THIS */}
                      {item.sacNumber || "-"}
                    </div>
                    <div className="col-span-1 text-center text-gray-700">
                      {item.quantity}
                    </div>
                    <div className="col-span-2 text-right text-gray-700">
                      {getCurrencySymbol(previewData.currency)}
                      {item.rate.toFixed(2)}
                    </div>
                    <div className="col-span-2 text-center text-gray-700 text-xs">
                      {item.paymentDate
                        ? new Date(item.paymentDate).toLocaleDateString()
                        : "-"}
                      {item.paymentMethod && (
                        <div className="text-gray-500 capitalize">
                          {item.paymentMethod.replace("_", " ")}
                        </div>
                      )}
                    </div>
                    <div className="col-span-2 text-right text-gray-700 font-medium">
                      {getCurrencySymbol(previewData.currency)}
                      {item.amount.toFixed(2)}
                    </div>
                  </div>
                ))}

                <div className="mt-8 space-y-2 text-sm">
                  <div className="flex justify-between text-base">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">
                      {getCurrencySymbol(previewData.currency)}
                      {previewData.subtotal.toFixed(2)}
                    </span>
                  </div>
                  {previewData.billingType === "gst" && (
                    <div className="flex justify-between text-base">
                      <span className="text-gray-600">
                        GST ({previewData.taxRate}%):
                      </span>
                      <span className="font-semibold">
                        {getCurrencySymbol(previewData.currency)}
                        {previewData.taxAmount.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {/* Show paid amount in preview */}
                  {previewData.paidAmount > 0 && (
                    <>
                      <div className="flex justify-between text-base border-t pt-3">
                        <span className="text-gray-600">Total Amount:</span>
                        <span className="font-semibold">
                          {getCurrencySymbol(previewData.currency)}
                          {previewData.total.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex justify-between text-base text-green-600">
                        <span className="font-medium">Amount Paid:</span>
                        <span className="font-semibold">
                          - {getCurrencySymbol(previewData.currency)}
                          {previewData.paidAmount.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex justify-between font-bold text-xl border-t pt-3">
                        <span className="text-gray-900">Remaining Amount:</span>
                        <span
                          className={
                            previewData.remainingAmount === 0
                              ? "text-green-600"
                              : "text-orange-600"
                          }
                        >
                          {getCurrencySymbol(previewData.currency)}
                          {previewData.remainingAmount.toFixed(2)}
                          {previewData.remainingAmount === 0 && " ✓"}
                        </span>
                      </div>
                    </>
                  )}

                  {/* Original total when no payments */}
                  {(!previewData.paidAmount ||
                    previewData.paidAmount === 0) && (
                    <div className="flex justify-between font-bold text-xl border-t pt-3">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-blue-600">
                        {getCurrencySymbol(previewData.currency)}
                        {previewData.total.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                {previewData.notes && (
                  <div className="mt-8 pt-6 border-t border-gray-300">
                    <h4 className="font-semibold text-gray-900 mb-3">Notes:</h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {previewData.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditInvoice;
