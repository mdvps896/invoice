import { NextResponse } from "next/server";
import jsPDF from "jspdf";
import "jspdf-autotable";

// Helper function to convert currency to INR (same logic as frontend)
const convertToINR = (amount, currency, exchangeRates) => {
  if (!amount || isNaN(amount)) return 0;
  if (currency === "INR") return parseFloat(amount);

  const rate = exchangeRates?.[currency];
  if (rate) {
    const converted = parseFloat(amount) / rate;
    return converted;
  }

  // Fallback rates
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

  return parseFloat(amount) / (fallbackRates[currency] || 1);
};

// Function to get date range for a period
const getDateRangeForPeriod = (period, customDates = null) => {
  const now = new Date();
  let startDate = new Date();
  let endDate = new Date();
  let periodLabel = "";
  let dateRangeLabel = "";

  switch (period) {
    case "today":
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "Today";
      dateRangeLabel = startDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      break;

    case "yesterday":
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "Yesterday";
      dateRangeLabel = startDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      break;

    case "this_week":
      // Start of week (Monday)
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      startDate.setDate(diff);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "This Week";
      dateRangeLabel = `${startDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })} to ${endDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })}`;
      break;

    case "last_week":
      startDate.setDate(now.getDate() - now.getDay() - 6);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "Last Week";
      dateRangeLabel = `${startDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })} to ${endDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })}`;
      break;

    case "this_month":
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "This Month";
      dateRangeLabel = `${startDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      })}`;
      break;

    case "last_6_months":
      startDate.setMonth(now.getMonth() - 6);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "Last 6 Months";
      dateRangeLabel = `${startDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })} to ${endDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })}`;
      break;

    case "this_year":
      startDate = new Date(now.getFullYear(), 0, 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), 11, 31);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "This Year";
      dateRangeLabel = `${now.getFullYear()}`;
      break;

    case "last_year":
      startDate = new Date(now.getFullYear() - 1, 0, 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now.getFullYear() - 1, 11, 31);
      endDate.setHours(23, 59, 59, 999);
      periodLabel = "Last Year";
      dateRangeLabel = `${now.getFullYear() - 1}`;
      break;

    case "custom":
      if (customDates && customDates.from && customDates.to) {
        startDate = new Date(customDates.from);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(customDates.to);
        endDate.setHours(23, 59, 59, 999);
        periodLabel = "Custom Range";
        dateRangeLabel = `${startDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })} to ${endDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}`;
      } else {
        periodLabel = "Custom Range";
        dateRangeLabel = "No dates specified";
      }
      break;

    default:
      // "all_time"
      periodLabel = "All Time";
      dateRangeLabel = "All Dates";
      break;
  }

  return { periodLabel, dateRangeLabel };
};

export async function POST(request) {
  try {
    // Accept customSpending data from request
    const { 
      invoices, 
      customSpending, 
      summary, 
      filters, 
      exchangeRates 
    } = await request.json();

    // Use timePeriod from filters or fallback
    const timePeriod = filters?.invoiceTimePeriod || "all_time";
    const customDates = filters?.dateRange || {};

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    let yPosition = margin;

    // Title
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(20);
    pdf.setTextColor(0, 0, 0);
    pdf.text("PROFITS, LOSSES & EXPENSES REPORT", pageWidth / 2, yPosition, { align: "center" });
    
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    yPosition += 10;
    const today = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
    pdf.text(`Generated on: ${today}`, pageWidth / 2, yPosition, { align: "center" });
    
    yPosition += 8;

    // Get period and date range
    const { periodLabel, dateRangeLabel } = getDateRangeForPeriod(timePeriod, customDates);
    
    // Show period information with date range
    let periodText = periodLabel;
    if (timePeriod !== "all_time" && dateRangeLabel !== "All Dates") {
      periodText = `${periodLabel} (${dateRangeLabel})`;
    }
    
    if (timePeriod !== "all_time") {
      yPosition += 2;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(0, 0, 0);
      pdf.text(`Period: ${periodText}`, pageWidth / 2, yPosition, { align: "center" });
      yPosition += 8;
    }
    
    yPosition += 2;

    // Currency conversion note
    pdf.setFontSize(9);
    pdf.setTextColor(80, 80, 80);
    pdf.text("All amounts converted to Indian Rupees (INR)", pageWidth / 2, yPosition, { align: "center" });
    
    yPosition += 15;

    // =====================
    // SUMMARY SECTION
    // =====================
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.setTextColor(0, 0, 0);
    pdf.text("SUMMARY", margin, yPosition);
    yPosition += 8;

    pdf.setDrawColor(200, 200, 200);
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Calculate summary values
    const totalInvoices = summary?.totalInvoices || invoices.length;
    const totalProfit = summary?.totalProfit || invoices.reduce((sum, inv) => sum + (Number(inv.profit) || 0), 0);
    const totalLoss = summary?.totalLoss || invoices.reduce((sum, inv) => sum + (Number(inv.loss) || 0), 0);
    const totalExpenses = summary?.totalSpending || customSpending.reduce((sum, spending) => 
      sum + (spending.amountINR || convertToINR(spending.amount, spending.currency, exchangeRates)), 0);
    
    const netResult = totalProfit - totalLoss - totalExpenses;

    // Summary Data in table format
    const summaryData = [
      ["Total Invoices", totalInvoices.toString()],
      ["Total Profit (INR)", `Rs.${totalProfit.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ["Total Loss (INR)", `Rs.${totalLoss.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ["Total Expenses (INR)", `Rs.${totalExpenses.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ["Net Result (INR)", `Rs.${netResult.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]
    ];

    // Draw summary table
    pdf.setFontSize(11);
    summaryData.forEach(([label, value], index) => {
      const rowY = yPosition + (index * 10);
      
      pdf.setFont("helvetica", "bold");
      pdf.text(`${label}:`, margin + 5, rowY);
      pdf.setFont("helvetica", "normal");
      
      // Color coding
      if (label.includes("Profit")) {
        pdf.setTextColor(0, 128, 0); // Green for profit
      } else if (label.includes("Loss") || label.includes("Expenses")) {
        pdf.setTextColor(255, 0, 0); // Red for loss and expenses
      } else if (label.includes("Net Result")) {
        if (netResult >= 0) {
          pdf.setTextColor(0, 128, 0); // Green for positive net result
        } else {
          pdf.setTextColor(255, 0, 0); // Red for negative net result
        }
      } else {
        pdf.setTextColor(0, 0, 0); // Black for others
      }
      
      pdf.text(value, margin + 70, rowY);
      pdf.setTextColor(0, 0, 0);
    });

    yPosition += 60; // Increased spacing for more summary rows

    // =====================
    // INVOICES TABLE
    // =====================
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text("INVOICE DETAILS", margin, yPosition);
    yPosition += 8;

    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Prepare invoice table data
    const tableData = invoices.map(invoice => {
      const profit = Number(invoice.profit) || 0;
      const loss = Number(invoice.loss) || 0;
      const totalINR = invoice.totalINR || convertToINR(invoice.total, invoice.currency, exchangeRates);
      
      // Show profit if exists, otherwise show loss, otherwise show dash
      let profitLossValue = "-";
      if (profit > 0) {
        profitLossValue = `+${profit.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      } else if (loss > 0) {
        profitLossValue = `-${loss.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }

      return [
        new Date(invoice.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        invoice.invoiceNumber,
        invoice.customerName.substring(0, 20) + (invoice.customerName.length > 20 ? "..." : ""),
        invoice.currency,
        `${invoice.total?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        `${totalINR.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1).replace("_", " "),
        profitLossValue
      ];
    });

    // Add autoTable for invoices
    pdf.autoTable({
      startY: yPosition,
      head: [["Date", "Invoice #", "Customer", "Curr", "Original", "INR", "Status", "Profit/Loss"]],
      body: tableData,
      margin: { left: margin, right: margin },
      headStyles: {
        fillColor: [230, 230, 250],
        textColor: [0, 0, 0],
        fontStyle: "bold",
        fontSize: 8
      },
      bodyStyles: {
        fontSize: 7,
        textColor: [0, 0, 0]
      },
      alternateRowStyles: {
        fillColor: [248, 248, 248]
      },
      columnStyles: {
        0: { cellWidth: 22 }, // Date
        1: { cellWidth: 25 }, // Invoice #
        2: { cellWidth: 30 }, // Customer
        3: { cellWidth: 15 }, // Currency
        4: { cellWidth: 25, halign: 'right' }, // Original
        5: { cellWidth: 25, halign: 'right' }, // INR
        6: { cellWidth: 20 }, // Status
        7: { cellWidth: 25, halign: 'right' } // Profit/Loss
      },
      didDrawCell: (data) => {
        // Color code profit/loss cells
        if (data.column.index === 7) {
          const cellValue = data.cell.raw;
          if (cellValue.startsWith('+')) {
            pdf.setTextColor(0, 128, 0); // Green for profit
          } else if (cellValue.startsWith('-')) {
            pdf.setTextColor(255, 0, 0); // Red for loss
          } else {
            pdf.setTextColor(100, 100, 100); // Gray for neutral
          }
        }
        // Color code INR amount cells
        else if (data.column.index === 5) {
          pdf.setTextColor(0, 0, 128); // Blue for INR amounts
        }
        else {
          pdf.setTextColor(0, 0, 0);
        }
      },
      willDrawCell: (data) => {
        // Add color coding after cell is drawn
        if (data.column.index === 7) {
          const cellValue = data.cell.raw;
          if (cellValue.startsWith('+')) {
            pdf.setFillColor(230, 255, 230); // Light green background for profit
          } else if (cellValue.startsWith('-')) {
            pdf.setFillColor(255, 230, 230); // Light red background for loss
          } else {
            pdf.setFillColor(245, 245, 245); // Light gray for neutral
          }
          pdf.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, "F");
        }
        else if (data.column.index === 5) {
          pdf.setFillColor(230, 230, 255); // Light blue background for INR amounts
          pdf.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, "F");
        }
      }
    });

    // Get the final Y position after the invoices table
    yPosition = pdf.lastAutoTable.finalY + 15;

    // =====================
    // CUSTOM SPENDING TABLE
    // =====================
    if (customSpending && customSpending.length > 0) {
      // Check if we need a new page
      if (yPosition > 220) {
        pdf.addPage();
        yPosition = margin;
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.text("CUSTOM EXPENSES", margin, yPosition);
      yPosition += 8;

      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      // Prepare spending table data
      const spendingTableData = customSpending.map(spending => {
        const amountINR = spending.amountINR || convertToINR(spending.amount, spending.currency, exchangeRates);
        
        return [
          new Date(spending.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          spending.description.substring(0, 25) + (spending.description.length > 25 ? "..." : ""),
          spending.vendor?.substring(0, 15) || "-",
          spending.currency,
          `${spending.amount?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          `${amountINR.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          spending.paymentMethod.charAt(0).toUpperCase() + spending.paymentMethod.slice(1).replace('_', ' ')
        ];
      });

      // Add autoTable for spending
      pdf.autoTable({
        startY: yPosition,
        head: [["Date", "Description", "Vendor", "Curr", "Original", "INR", "Payment Method"]],
        body: spendingTableData,
        margin: { left: margin, right: margin },
        headStyles: {
          fillColor: [255, 230, 230], // Light red header for expenses
          textColor: [0, 0, 0],
          fontStyle: "bold",
          fontSize: 8
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [0, 0, 0]
        },
        alternateRowStyles: {
          fillColor: [255, 248, 248]
        },
        columnStyles: {
          0: { cellWidth: 22 }, // Date
          1: { cellWidth: 40 }, // Description
          2: { cellWidth: 25 }, // Vendor
          3: { cellWidth: 15 }, // Currency
          4: { cellWidth: 25, halign: 'right' }, // Original
          5: { cellWidth: 25, halign: 'right' }, // INR
          6: { cellWidth: 28 } // Payment Method
        },
        didDrawCell: (data) => {
          // Color code INR amount cells in red for expenses
          if (data.column.index === 5) {
            pdf.setTextColor(255, 0, 0); // Red for expense amounts
          }
          else {
            pdf.setTextColor(0, 0, 0);
          }
        },
        willDrawCell: (data) => {
          // Add red background for expense amounts
          if (data.column.index === 5) {
            pdf.setFillColor(255, 230, 230); // Light red background for expense amounts
            pdf.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, "F");
          }
        }
      });

      yPosition = pdf.lastAutoTable.finalY + 10;
    }

    // =====================
    // FOOTER
    // =====================
    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text("All amounts are converted to Indian Rupees (INR) using current exchange rates", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 5;
    pdf.text("This is an automatically generated profits, losses & expenses report.", pageWidth / 2, yPosition, { align: "center" });

    // Return PDF
    const pdfBuffer = Buffer.from(pdf.output("arraybuffer"));
    
    // Update filename to reflect it includes expenses
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="profits-losses-expenses-report-${Date.now()}.pdf"`
      }
    });

  } catch (error) {
    console.error("Error generating profits report:", error);
    return NextResponse.json(
      { error: "Failed to generate report", details: error.message },
      { status: 500 }
    );
  }
}