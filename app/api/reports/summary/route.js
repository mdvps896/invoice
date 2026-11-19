// app/api/reports/summary/route.js
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import { getExchangeRates } from "@/lib/exchangeRates";
import { Op } from "sequelize";
import Invoice, { InvoiceItem } from "@/models/Invoice";

// Fetch exchange rates from API
const fetchExchangeRates = () => getExchangeRates(getFallbackRates);

// Fallback rates if API fails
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

// Convert any currency to INR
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

export async function GET(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "last_6_months";
    const status = searchParams.get("status") || "all";
    const currency = searchParams.get("currency") || "all";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Fetch exchange rates
    const exchangeRates = await fetchExchangeRates();

    // Build date filter based on period
    let dateFilter = {};
    const now = new Date();

    switch (period) {
      case "today":
        dateFilter = {
          date: {
            [Op.gte]: new Date(now.setHours(0, 0, 0, 0)),
            [Op.lte]: new Date(now.setHours(23, 59, 59, 999))
          }
        };
        break;
      case "last_week":
        const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFilter = { date: { [Op.gte]: lastWeek, [Op.lte]: now } };
        break;
      case "last_month":
        const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        dateFilter = { date: { [Op.gte]: lastMonth, [Op.lte]: now } };
        break;
      case "last_3_months":
        const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        dateFilter = { date: { [Op.gte]: threeMonthsAgo, [Op.lte]: now } };
        break;
      case "last_6_months":
        const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        dateFilter = { date: { [Op.gte]: sixMonthsAgo, [Op.lte]: now } };
        break;
      case "this_year":
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        dateFilter = { date: { [Op.gte]: startOfYear, [Op.lte]: now } };
        break;
      case "last_year":
        const startOfLastYear = new Date(now.getFullYear() - 1, 0, 1);
        const endOfLastYear = new Date(now.getFullYear() - 1, 11, 31);
        dateFilter = { date: { [Op.gte]: startOfLastYear, [Op.lte]: endOfLastYear } };
        break;
      case "custom":
        if (startDate && endDate) {
          dateFilter = {
            date: {
              [Op.gte]: new Date(startDate),
              [Op.lte]: new Date(endDate + "T23:59:59.999Z")
            }
          };
        }
        break;
      // "all_time" - no date filter
    }

    // Build query
    let query = { businessId, ...dateFilter };

    // Add status filter
    if (status !== "all") {
      query.status = status;
    }

    // Add currency filter
    if (currency !== "all") {
      query.currency = currency;
    }

    // Fetch invoices with the query - INCLUDE paidAmount and remainingAmount
    const invoices = await Invoice.findAll({
      where: query,
      include: [{ model: InvoiceItem, as: "items" }],
      order: [
        ["date", "DESC"],
        [{ model: InvoiceItem, as: "items" }, "id", "ASC"],
      ],
    });

    // ============================================
    // CORRECTED CALCULATIONS (matching dashboard logic)
    // ============================================

    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(inv => inv.status === "paid").length;
    const partiallyPaidInvoices = invoices.filter(inv => inv.status === "partially_paid").length;
    const pendingInvoices = invoices.filter(inv => inv.status === "pending").length;
    
    // TOTAL EXPECTED REVENUE = Sum of all invoice totals
    const totalExpectedRevenueINR = invoices.reduce((sum, inv) => {
      const amountINR = convertToINR(
        parseFloat(inv.total) || 0,
        inv.currency,
        exchangeRates
      );
      return sum + amountINR;
    }, 0);

    // TOTAL PAID AMOUNT = Use correct logic based on status
    const totalPaidINR = invoices.reduce((sum, inv) => {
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

    // TOTAL PENDING AMOUNT = Expected Revenue - Total Paid
    const totalPendingINR = totalExpectedRevenueINR - totalPaidINR;

    console.log("Reports API Stats:", {
      totalInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      pendingInvoices,
      totalExpectedRevenue: Math.round(totalExpectedRevenueINR),
      totalPaid: Math.round(totalPaidINR),
      totalPending: Math.round(totalPendingINR),
      verification: `${Math.round(totalPaidINR)} + ${Math.round(totalPendingINR)} = ${Math.round(totalPaidINR + totalPendingINR)} (should equal ${Math.round(totalExpectedRevenueINR)})`,
    });

    return NextResponse.json({
      totalInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      pendingInvoices,
      totalExpectedRevenue: Math.round(totalExpectedRevenueINR),
      totalPaid: Math.round(totalPaidINR),
      totalPending: Math.round(totalPendingINR),
      exchangeRates,
      invoices: invoices.map(inv => ({
        _id: String(inv.id),
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customerName,
        date: inv.date,
        currency: inv.currency,
        billingType: inv.billingType,
        items: inv.toJSON().items,
        total: inv.total,
        paidAmount: inv.paidAmount || 0,
        remainingAmount: inv.remainingAmount || 0,
        totalINR: Math.round(convertToINR(inv.total || 0, inv.currency, exchangeRates)),
        paidAmountINR: Math.round(convertToINR(
          inv.status === "paid" ? inv.total : (inv.paidAmount || 0),
          inv.currency,
          exchangeRates
        )),
        remainingAmountINR: Math.round(convertToINR(inv.remainingAmount || 0, inv.currency, exchangeRates)),
        status: inv.status
      }))
    });

  } catch (error) {
    console.error("Error fetching report summary:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}