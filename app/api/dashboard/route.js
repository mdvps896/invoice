// app/api/dashboard/route.js
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import { getExchangeRates } from "@/lib/exchangeRates";
import Invoice, { InvoiceItem } from "@/models/Invoice";
import Customer from "@/models/Customer";
import Product from "@/models/Product";

const fetchExchangeRates = () => getExchangeRates(getFallbackRates);

const getFallbackRates = () => {
  return {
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
};

const convertToINR = (amount, currency, rates) => {
  if (currency === "INR") return amount;

  const rate = rates?.[currency];
  if (rate) {
    const converted = amount / rate;
    return converted;
  }

  console.warn(`No exchange rate found for ${currency}, using fallback`);
  const fallbackRates = getFallbackRates();
  return amount / (fallbackRates[currency] || 1);
};

export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    const exchangeRates = await fetchExchangeRates();

    // Fetch ALL invoices for accurate calculations (not just last 10)
    const [allInvoices, customers, products] = await Promise.all([
      Invoice.findAll({ where: { businessId }, order: [["date", "DESC"], ["id", "DESC"]] }),
      Customer.findAll({ where: { businessId }, attributes: ["id"] }),
      Product.findAll({ where: { businessId }, attributes: ["id"] }),
    ]);

    // Get recent invoices for display (last 10)
    const recentInvoices = allInvoices
      .map((invoice) => invoice.toJSON())
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10)
      .map((invoice) => ({
        ...invoice,
        customerName: invoice.customerName || "Unknown Customer",
      }));

    // Calculate invoice counts by status
    const totalInvoices = allInvoices.length;
    const pendingInvoices = allInvoices.filter(
      (inv) => inv.status === "pending"
    ).length;
    const paidInvoices = allInvoices.filter(
      (inv) => inv.status === "paid"
    ).length;
    const partiallyPaidInvoices = allInvoices.filter(
      (inv) => inv.status === "partially_paid"
    ).length;

    // ============================================
    // CORRECTED CALCULATIONS
    // ============================================

    // 1. TOTAL EXPECTED REVENUE = Sum of ALL invoice totals (regardless of status)
    const totalExpectedRevenueINR = allInvoices.reduce((sum, inv) => {
      const amountINR = convertToINR(
        parseFloat(inv.total) || 0,
        inv.currency,
        exchangeRates
      );
      return sum + amountINR;
    }, 0);

    // 2. TOTAL PAID AMOUNT = Correct logic based on status
    const totalPaidAmountINR = allInvoices.reduce((sum, inv) => {
      let paidAmount = 0;
      
      if (inv.status === "paid") {
        // For fully paid invoices, the entire total is paid
        paidAmount = parseFloat(inv.total) || 0;
      } else if (inv.status === "partially_paid") {
        // For partially paid, use the paidAmount field
        paidAmount = parseFloat(inv.paidAmount) || 0;
      }
      // For "pending" status, paidAmount remains 0

      const amountINR = convertToINR(paidAmount, inv.currency, exchangeRates);
      return sum + amountINR;
    }, 0);

    // 3. TOTAL PENDING AMOUNT = Expected Revenue - Total Paid
    const totalPendingAmountINR = totalExpectedRevenueINR - totalPaidAmountINR;

    // Additional useful metrics
    const totalCustomers = customers.length;
    const totalProducts = products.length;

    // Prepare stats object
    const stats = {
      totalInvoices,
      pendingInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      totalExpectedRevenue: Math.round(totalExpectedRevenueINR), // Total of all invoices
      totalPaidAmount: Math.round(totalPaidAmountINR), // Total actually paid
      totalPendingAmount: Math.round(totalPendingAmountINR), // Total remaining
      totalCustomers,
      totalProducts,
      exchangeRates,
    };

    console.log("Dashboard Stats (Corrected):", {
      totalInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      pendingInvoices,
      totalExpectedRevenue: Math.round(totalExpectedRevenueINR),
      totalPaidAmount: Math.round(totalPaidAmountINR),
      totalPendingAmount: Math.round(totalPendingAmountINR),
      verification: `${Math.round(totalPaidAmountINR)} + ${Math.round(totalPendingAmountINR)} = ${Math.round(totalPaidAmountINR + totalPendingAmountINR)} (should equal ${Math.round(totalExpectedRevenueINR)})`,
    });

    return NextResponse.json({
      stats,
      recentInvoices,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      {
        message: "Error fetching dashboard data",
        error: error.message,
      },
      { status: 500 }
    );
  }
}