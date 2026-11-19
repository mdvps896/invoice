// app/(User)/dashboard/page.jsx
"use client";
import React, { useState, useEffect } from "react";
import {
  FaFileInvoice,
  FaUsers,
  FaChartBar,
  FaPlus,
  FaRupeeSign,
  FaBox,
  FaClock,
  FaCheckCircle,
  FaMoneyBillWave,
} from "react-icons/fa";
import { MdOutlinePendingActions, MdPaid } from "react-icons/md";

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalInvoices: 0,
    pendingInvoices: 0,
    paidInvoices: 0,
    partiallyPaidInvoices: 0,
    totalExpectedRevenue: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
    totalCustomers: 0,
    totalProducts: 0,
  });
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/dashboard");
      const data = await response.json();

      if (response.ok) {
        setStats(data.stats);
        setRecentInvoices(data.recentInvoices || []);
      } else {
        console.error("Failed to fetch dashboard data");
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const convertToINR = (amount, currency, rates) => {
    if (currency === "INR") return amount;

    const rate = rates?.[currency];
    if (rate) {
      return amount / rate;
    }

    const fallbackRates = {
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
    };

    return amount / (fallbackRates[currency] || 1);
  };

  // Updated statsCards with correct labels and calculations
  const statsCards = [
    {
      title: "Total Invoices",
      value: stats.totalInvoices,
      backgroundColor: "bg-blue-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaFileInvoice,
    },
    {
      title: "Pending Invoices",
      value: stats.pendingInvoices,
      backgroundColor: "bg-yellow-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: MdOutlinePendingActions,
    },
    {
      title: "Partially Paid",
      value: stats.partiallyPaidInvoices,
      backgroundColor: "bg-orange-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaChartBar,
    },
    {
      title: "Paid Invoices",
      value: stats.paidInvoices,
      backgroundColor: "bg-green-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: MdPaid,
    },
    {
      title: "Expected Revenue",
      value: formatCurrency(stats.totalExpectedRevenue, "INR"),
      subtitle: "Total of all invoices",
      backgroundColor: "bg-purple-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaRupeeSign,
    },
    {
      title: "Total Paid",
      value: formatCurrency(stats.totalPaidAmount, "INR"),
      subtitle: "Amount received",
      backgroundColor: "bg-teal-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaCheckCircle,
    },
    {
      title: "Total Pending",
      value: formatCurrency(stats.totalPendingAmount, "INR"),
      subtitle: "Amount remaining",
      backgroundColor: "bg-red-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaClock,
    },
    {
      title: "Total Customers",
      value: stats.totalCustomers,
      backgroundColor: "bg-pink-400",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaUsers,
    },
    {
      title: "Total Services",
      value: stats.totalProducts,
      backgroundColor: "bg-indigo-500",
      textColor: "text-black",
      iconColor: "text-black",
      icon: FaBox,
    },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "text-green-600 bg-green-100";
      case "partially_paid":
        return "text-orange-600 bg-orange-100";
      case "pending":
        return "text-yellow-600 bg-yellow-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Loading Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <div
              key={item}
              className="bg-white p-6 rounded-lg shadow-sm border animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-6 bg-gray-200 rounded w-12"></div>
                </div>
                <div className="w-8 h-8 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Loading Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="bg-white p-6 rounded-lg shadow-sm border animate-pulse"
            >
              <div className="w-12 h-12 bg-gray-200 rounded-lg mx-auto mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-24 mx-auto mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-32 mx-auto mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-full"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Stats Cards - 9 cards in responsive grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
        {statsCards.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <div
              key={index}
              className={`${stat.backgroundColor} p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${stat.textColor} opacity-90`}>
                    {stat.title}
                  </p>
                  <p className={`text-2xl font-bold ${stat.textColor} mt-2`}>
                    {stat.value}
                  </p>
                  {stat.subtitle && (
                    <p className={`text-xs ${stat.textColor} opacity-75 mt-1`}>
                      {stat.subtitle}
                    </p>
                  )}
                </div>
                <div className="p-3 rounded-lg bg-white bg-opacity-20">
                  <IconComponent className={`w-6 h-6 ${stat.iconColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      

      {/* Recent Invoices */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-800">
            Recent Invoices (Dates)
          </h3>
          <a
            href="/dashboard/invoices"
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View All
          </a>
        </div>

        {recentInvoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Invoice #
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Customer
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Date
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Amount
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map((invoice) => (
                  <tr key={invoice._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <a
                        href={`/dashboard/invoices/${invoice._id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        {invoice.invoiceNumber}
                      </a>
                    </td>
                    <td className="py-3 px-4">{invoice.customerName}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {new Date(invoice.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-medium">
                      <div>
                        <div className="font-semibold">
                          {formatCurrency(invoice.total, invoice.currency)}
                        </div>
                        {invoice.currency !== "INR" && (
                          <div className="text-xs text-gray-500 mt-1">
                            ≈{" "}
                            {formatCurrency(
                              convertToINR(
                                invoice.total,
                                invoice.currency,
                                stats.exchangeRates
                              ),
                              "INR"
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          invoice.status
                        )}`}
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
        ) : (
          <div className="text-center py-8 text-gray-500">
            <FaFileInvoice className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p>No invoices found. Create your first invoice to get started.</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <FaPlus className="w-6 h-6 text-blue-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-2">Create Invoice</h4>
          <p className="text-sm text-gray-600 mb-4">
            Create a new invoice for your customer
          </p>
          <a
            href="/dashboard/invoices/create"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 transition-colors"
          >
            New Invoice
          </a>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <FaUsers className="w-6 h-6 text-green-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-2">Add Customer</h4>
          <p className="text-sm text-gray-600 mb-4">
            Add a new customer to your database
          </p>
          <a
            href="/dashboard/customers/create"
            className="inline-block bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 transition-colors"
          >
            Add Customer
          </a>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border text-center hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <FaBox className="w-6 h-6 text-purple-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-2">Add Product</h4>
          <p className="text-sm text-gray-600 mb-4">
            Add a new product to your catalog
          </p>
          <a
            href="/dashboard/products/create"
            className="inline-block bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700 transition-colors"
          >
            Add Product
          </a>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;