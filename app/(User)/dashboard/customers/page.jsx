// app/(User)/dashboard/customers/page.jsx
"use client";
import React, { useState, useEffect } from "react";
import { Button, Input } from "@/components/ui";
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaExclamationTriangle,
  FaTrash,
  FaFileInvoice,
  FaTimes,
  FaDownload,
  FaEye
} from "react-icons/fa";
import { useRouter } from "next/navigation";

const CustomersPage = () => {
  const router = useRouter();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerInvoices, setCustomerInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [showInvoicesModal, setShowInvoicesModal] = useState(false);

  // Fetch customers from API
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/customers");

      if (!res.ok) {
        throw new Error("Failed to fetch customers");
      }

      const data = await res.json();
      setCustomers(data);
    } catch (err) {
      console.error("Error fetching customers:", err);
      setError("Failed to load customers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch invoices for a specific customer
  const fetchCustomerInvoices = async (customerId, customerName) => {
    try {
      setInvoicesLoading(true);
      setSelectedCustomer({ _id: customerId, name: customerName });

      const res = await fetch(`/api/customers/${customerId}/invoices`);
      
      if (!res.ok) {
        throw new Error("Failed to fetch customer invoices");
      }

      const data = await res.json();
      setCustomerInvoices(data);
      setShowInvoicesModal(true);
    } catch (err) {
      console.error("Error fetching customer invoices:", err);
      alert("Failed to load customer invoices. Please try again.");
    } finally {
      setInvoicesLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Filter customers based on search
  const filteredCustomers = customers.filter((customer) => {
    return (
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.email &&
        customer.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (customer.phone && customer.phone.includes(searchTerm))
    );
  });

  const formatAddress = (address) => {
    if (!address || !address.street) return "No address";
    const parts = [
      address.street,
      address.city,
      address.state,
      address.pincode,
    ].filter(Boolean);
    return parts.join(", ");
  };

  const formatCurrency = (amount, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "text-green-600 bg-green-100";
      case "pending":
        return "text-orange-600 bg-orange-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const handleDelete = async (customerId, customerName) => {
    if (confirm(`Are you sure you want to permanently delete "${customerName}"? This action cannot be undone.`)) {
      try {
        const res = await fetch(`/api/customers/${customerId}`, {
          method: "DELETE",
        });

        if (res.ok) {
          // Refresh the customers list
          fetchCustomers();
          alert('Customer deleted successfully!');
        } else {
          alert("Error deleting customer");
        }
      } catch (error) {
        console.error("Error deleting customer:", error);
        alert("Error deleting customer");
      }
    }
  };

  const closeInvoicesModal = () => {
    setShowInvoicesModal(false);
    setSelectedCustomer(null);
    setCustomerInvoices([]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading customers...</div>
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
            onClick={fetchCustomers}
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Customers</h1>
          <p className="text-gray-600">Manage your customer database</p>
        </div>
        <Button variant="plain"
          onClick={() => router.push("/dashboard/customers/create")}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 mt-4 sm:mt-0"
        >
          <FaPlus className="w-4 h-4 mr-2" />
          Add Customer
        </Button>
      </div>

      {/* Stats Card - Simple */}
      <div className="bg-white p-6 rounded-lg shadow-sm border mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">
              Total Customers
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-2">
              {customers.length}
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <FaUser className="w-6 h-6 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            type="text"
            placeholder="Search customers by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Customers Grid/List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FaUser className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {customers.length === 0
                ? "No customers yet"
                : "No customers found"}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchTerm
                ? "Try changing your search term."
                : "Get started by adding your first customer."}
            </p>
            {!searchTerm && customers.length === 0 && (
              <Button variant="plain"
                onClick={() => router.push("/dashboard/customers/create")}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <FaPlus className="w-4 h-4 mr-2" />
                Add Your First Customer
              </Button>
            )}
          </div>
        ) : (
          filteredCustomers.map((customer) => (
            <div
              key={customer._id}
              className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow"
            >
              {/* Customer Header */}
              <div className="p-6 border-b">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">
                      {customer.name}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="plain"
                      onClick={() =>
                        router.push(`/dashboard/customers/${customer._id}/edit`)
                      }
                      className="text-green-600 hover:text-green-800 p-1"
                      title="Edit Customer"
                    >
                      <FaEdit className="w-4 h-4" />
                    </Button>
                    <Button variant="plain"
                      onClick={() => handleDelete(customer._id, customer.name)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete Customer"
                    >
                      <FaTrash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="text-sm text-gray-600">
                  Added: {new Date(customer.createdAt).toLocaleDateString("en-IN")}
                </div>
              </div>

              {/* Customer Details */}
              <div className="p-6">
                <div className="space-y-3">
                  {customer.email && (
                    <div className="flex items-center text-sm text-gray-600">
                      <FaEnvelope className="w-4 h-4 mr-3 text-gray-400" />
                      <span className="truncate">{customer.email}</span>
                    </div>
                  )}

                  {customer.phone && (
                    <div className="flex items-center text-sm text-gray-600">
                      <FaPhone className="w-4 h-4 mr-3 text-gray-400" />
                      <span>{customer.phone}</span>
                    </div>
                  )}

                  {customer.address && customer.address.street && (
                    <div className="flex items-start text-sm text-gray-600">
                      <FaMapMarkerAlt className="w-4 h-4 mr-3 text-gray-400 mt-0.5" />
                      <span className="flex-1">
                        {formatAddress(customer.address)}
                      </span>
                    </div>
                  )}

                  {customer.gstin && (
                    <div className="text-xs text-gray-500">
                      <strong>GSTIN:</strong> {customer.gstin}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="px-6 py-4 bg-gray-50 border-t space-y-2">
                <Button variant="plain"
                  onClick={() =>
                    router.push(
                      `/dashboard/invoices/create?customerId=${customer._id}`
                    )
                  }
                  className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium py-2 border border-blue-200 rounded-md hover:bg-blue-50 transition-colors"
                >
                  Create Invoice for {customer.name.split(" ")[0]}
                </Button>
                
                <Button variant="plain"
                  onClick={() => fetchCustomerInvoices(customer._id, customer.name)}
                  className="w-full flex items-center justify-center text-sm text-green-600 hover:text-green-800 font-medium py-2 border border-green-200 rounded-md hover:bg-green-50 transition-colors"
                >
                  <FaFileInvoice className="w-4 h-4 mr-2" />
                  View Previous Invoices
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Customer Invoices Modal */}
      {showInvoicesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Invoices for {selectedCustomer?.name}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {customerInvoices.length} invoice(s) found
                  </p>
                </div>
                <Button variant="plain"
                  onClick={closeInvoicesModal}
                  className="p-2 text-gray-400 hover:text-gray-600"
                >
                  <FaTimes className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="p-6">
              {invoicesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-600 mt-2">Loading invoices...</p>
                </div>
              ) : customerInvoices.length === 0 ? (
                <div className="text-center py-8">
                  <FaFileInvoice className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    No Invoices Found
                  </h4>
                  <p className="text-gray-500 mb-4">
                    This customer doesn't have any invoices yet.
                  </p>
                  <Button variant="plain"
                    onClick={() => {
                      closeInvoicesModal();
                      router.push(`/dashboard/invoices/create?customerId=${selectedCustomer?._id}`);
                    }}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    <FaPlus className="w-4 h-4 mr-2" />
                    Create First Invoice
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {customerInvoices.map((invoice) => (
                    <div
                      key={invoice._id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {invoice.invoiceNumber}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {new Date(invoice.date).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                            </span>
                          </div>
                          
                          <div className="mt-2 text-sm text-gray-600">
                            <p>
                              <strong>Amount:</strong> {formatCurrency(invoice.total, invoice.currency)}
                            </p>
                            <p>
                              <strong>Billing Type:</strong> {invoice.billingType?.toUpperCase() || 'N/A'}
                            </p>
                            {invoice.items && invoice.items.length > 0 && (
                              <p className="truncate">
                                <strong>Services:</strong> {invoice.items.map(item => item.description).join(', ')}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Button variant="plain"
                            onClick={() => router.push(`/dashboard/invoices/${invoice._id}`)}
                            className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                            title="View Invoice"
                          >
                            <FaEye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t">
              <div className="flex justify-end">
                <Button variant="plain"
                  onClick={closeInvoicesModal}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomersPage;