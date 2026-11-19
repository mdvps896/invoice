// app/api/reports/export/route.js
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import { getExchangeRates } from "@/lib/exchangeRates";
import { Op } from "sequelize";
import Invoice, { InvoiceItem } from "@/models/Invoice";
import CompanySettings from "@/models/Settings";
import { generateReportPDF } from "@/lib/reportPdfGenerator";
import { generateExcelReport } from "@/lib/excelGenerator";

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
    const period = searchParams.get("period") || "all_time";
    const status = searchParams.get("status") || "all";
    const currency = searchParams.get("currency") || "all";
    const type = searchParams.get("type") || "pdf";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Fetch exchange rates
    const exchangeRates = await fetchExchangeRates();

    // Build date filter
    let dateFilter = {};
    const now = new Date();

    switch (period) {
      case "today":
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);
        dateFilter = { date: { [Op.gte]: todayStart, [Op.lte]: todayEnd } };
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
        const threeMonthsAgo = new Date(
          now.getTime() - 90 * 24 * 60 * 60 * 1000
        );
        dateFilter = { date: { [Op.gte]: threeMonthsAgo, [Op.lte]: now } };
        break;
      case "last_6_months":
        const sixMonthsAgo = new Date(
          now.getTime() - 180 * 24 * 60 * 60 * 1000
        );
        dateFilter = { date: { [Op.gte]: sixMonthsAgo, [Op.lte]: now } };
        break;
      case "this_year":
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        dateFilter = { date: { [Op.gte]: startOfYear, [Op.lte]: now } };
        break;
      case "last_year":
        const startOfLastYear = new Date(now.getFullYear() - 1, 0, 1);
        const endOfLastYear = new Date(
          now.getFullYear() - 1,
          11,
          31,
          23,
          59,
          59,
          999
        );
        dateFilter = { date: { [Op.gte]: startOfLastYear, [Op.lte]: endOfLastYear } };
        break;
      case "custom":
        if (startDate && endDate) {
          const customStart = new Date(startDate);
          const customEnd = new Date(endDate);
          customEnd.setHours(23, 59, 59, 999);
          dateFilter = { date: { [Op.gte]: customStart, [Op.lte]: customEnd } };
        }
        break;
      // "all_time" - no date filter
    }

    // Build query
    let query = { businessId, ...dateFilter };
    if (status !== "all") query.status = status;
    if (currency !== "all") query.currency = currency;

    // Fetch invoices - INCLUDE paidAmount and remainingAmount
    const invoices = await Invoice.findAll({
      where: query,
      include: [{ model: InvoiceItem, as: "items" }],
      order: [
        ["date", "DESC"],
        [{ model: InvoiceItem, as: "items" }, "id", "ASC"],
      ],
    });

    // ============================================
    // CORRECTED CALCULATIONS (matching summary API)
    // ============================================

    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter((inv) => inv.status === "paid").length;
    const partiallyPaidInvoices = invoices.filter((inv) => inv.status === "partially_paid").length;
    const pendingInvoices = invoices.filter((inv) => inv.status === "pending").length;

    // 1. TOTAL EXPECTED REVENUE = Sum of all invoice totals
    const totalExpectedRevenueINR = invoices.reduce((sum, inv) => {
      const amountINR = convertToINR(
        parseFloat(inv.total) || 0,
        inv.currency,
        exchangeRates
      );
      return sum + amountINR;
    }, 0);

    // 2. TOTAL PAID AMOUNT = Correct logic based on status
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

    // 3. TOTAL PENDING AMOUNT = Expected Revenue - Total Paid
    const totalPendingINR = totalExpectedRevenueINR - totalPaidINR;

    // Add INR converted amounts to each invoice
    const invoicesWithINR = invoices.map((inv) => {
      const totalINR = Math.round(
        convertToINR(inv.total || 0, inv.currency, exchangeRates)
      );
      
      // Calculate paid and remaining amounts based on status
      let paidAmountINR = 0;
      let remainingAmountINR = 0;
      
      if (inv.status === "paid") {
        paidAmountINR = totalINR;
        remainingAmountINR = 0;
      } else if (inv.status === "partially_paid") {
        paidAmountINR = Math.round(
          convertToINR(inv.paidAmount || 0, inv.currency, exchangeRates)
        );
        remainingAmountINR = Math.round(
          convertToINR(inv.remainingAmount || 0, inv.currency, exchangeRates)
        );
      } else {
        paidAmountINR = 0;
        remainingAmountINR = totalINR;
      }

      return {
        ...inv.toJSON(),
        totalINR,
        paidAmountINR,
        remainingAmountINR
      };
    });

    // Create report data object for PDF generator
    const reportData = {
      totalInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      pendingInvoices,
      totalExpectedRevenue: Math.round(totalExpectedRevenueINR),
      totalPaid: Math.round(totalPaidINR),
      totalPending: Math.round(totalPendingINR),
      exchangeRates,
    };

    console.log("Export API Report Data:", reportData);

    // Fetch company settings
    const companySettingsRow = await CompanySettings.findOne({ where: { businessId } });
    const companySettings = companySettingsRow ? companySettingsRow.toJSON() : null;

    if (type === "pdf") {
      const pdfBuffer = await generateReportPDF(
        invoicesWithINR,
        companySettings,
        {
          period,
          status,
          currency,
          startDate,
          endDate,
        },
        reportData
      );

      // Convert to Buffer for Node.js
      const buffer = Buffer.from(pdfBuffer);

      return new Response(buffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="business-report-${
            new Date().toISOString().split("T")[0]
          }.pdf"`,
        },
      });
    } else if (type === "excel") {
      try {
        console.log("Generating Excel report...");
        const excelBuffer = await generateExcelReport(
          invoicesWithINR,
          companySettings,
          {
            period,
            status,
            currency,
            startDate,
            endDate,
          },
          reportData
        );

        console.log(
          "Excel buffer generated successfully, length:",
          excelBuffer.length
        );

        return new Response(excelBuffer, {
          headers: {
            "Content-Type":
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="business-report-${
              new Date().toISOString().split("T")[0]
            }.xlsx"`,
          },
        });
      } catch (error) {
        console.error("Excel generation error:", error);
        return NextResponse.json(
          { message: `Error generating Excel file: ${error.message}` },
          { status: 500 }
        );
      }
    } else {
      return NextResponse.json(
        { message: "Invalid export type" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error exporting report:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}