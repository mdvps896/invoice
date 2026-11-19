// lib/reportPdfGenerator.js
import jsPDF from "jspdf";
import "jspdf-autotable";

export const generateReportPDF = async (
  invoices,
  companySettings,
  filters,
  reportData
) => {
  try {
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    let yPosition = margin;

    // Simple black color for everything
    const textColor = [0, 0, 0];

    // ===== HEADER SECTION =====
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.setTextColor(...textColor);
    pdf.text("BUSINESS REPORT", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;

    // Horizontal line
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;

    // Company Information
    pdf.setFontSize(11);
    pdf.setTextColor(...textColor);

    if (companySettings) {
      pdf.setFont("helvetica", "bold");
      pdf.text(
        companySettings.companyName || "MD Consultancy",
        margin,
        yPosition
      );
      yPosition += 5;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      if (companySettings.address) {
        const addr = companySettings.address;
        let addressText = "";
        if (addr.street) addressText += addr.street + ", ";
        if (addr.city) addressText += addr.city + ", ";
        if (addr.state) addressText += addr.state + " ";
        if (addr.pincode) addressText += addr.pincode;

        const addressLines = pdf.splitTextToSize(
          addressText,
          pageWidth - 2 * margin
        );
        addressLines.forEach((line) => {
          pdf.text(line, margin, yPosition);
          yPosition += 4;
        });
      }
    }

    yPosition += 6;

    // ===== FILTER INFORMATION =====
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text("Report Filters", margin, yPosition);
    yPosition += 5;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);

    let periodText = "";
    switch (filters.period) {
      case "today":
        periodText = "Today";
        break;
      case "last_week":
        periodText = "Last Week";
        break;
      case "last_month":
        periodText = "Last Month";
        break;
      case "last_3_months":
        periodText = "Last 3 Months";
        break;
      case "last_6_months":
        periodText = "Last 6 Months";
        break;
      case "this_year":
        periodText = "This Year";
        break;
      case "last_year":
        periodText = "Last Year";
        break;
      case "custom":
        periodText = `Custom: ${filters.startDate} to ${filters.endDate}`;
        break;
      default:
        periodText = "All Time";
    }

    pdf.text(`Period: ${periodText}`, margin, yPosition);
    yPosition += 4;

    let statusText = "All Status";
    if (filters.status === "paid") statusText = "Paid Only";
    else if (filters.status === "pending") statusText = "Pending Only";
    else if (filters.status === "partially_paid") statusText = "Partially Paid Only";
    
    pdf.text(`Status: ${statusText}`, margin, yPosition);
    yPosition += 4;

    pdf.text(
      `Currency: ${filters.currency === "all" ? "All Currencies" : filters.currency}`,
      margin,
      yPosition
    );
    yPosition += 8;

    // Horizontal line
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;

    // ============================================
    // FINANCIAL SUMMARY
    // ============================================
    
    const totalInvoices = reportData.totalInvoices || invoices.length;
    const paidInvoices = reportData.paidInvoices || 
      invoices.filter((inv) => inv.status === "paid").length;
    const pendingInvoices = reportData.pendingInvoices || 
      invoices.filter((inv) => inv.status === "pending").length;
    const partiallyPaidInvoices = reportData.partiallyPaidInvoices || 
      invoices.filter((inv) => inv.status === "partially_paid").length;
    
    const totalExpectedRevenue = reportData.totalExpectedRevenue || 0;
    const totalPaidINR = reportData.totalPaid || 0;
    const totalPendingINR = reportData.totalPending || 0;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text("Financial Summary", margin, yPosition);
    yPosition += 6;

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");

    // Simple summary table
    const summaryData = [
      ["Total Invoices", totalInvoices.toString(), ""],
      ["Paid Invoices", paidInvoices.toString(), ""],
      ["Partially Paid Invoices", partiallyPaidInvoices.toString(), ""],
      ["Pending Invoices", pendingInvoices.toString(), ""],
      ["", "", ""],
      ["Expected Revenue (INR)", "", totalExpectedRevenue.toLocaleString("en-IN")],
      ["Total Paid Amount (INR)", "", totalPaidINR.toLocaleString("en-IN")],
      ["Total Pending Amount (INR)", "", totalPendingINR.toLocaleString("en-IN")],
    ];

    pdf.autoTable({
      startY: yPosition,
      body: summaryData,
      margin: { left: margin, right: margin },
      styles: { 
        fontSize: 9, 
        cellPadding: 3,
        textColor: textColor,
        lineColor: [200, 200, 200],
        lineWidth: 0.1
      },
      columnStyles: {
        0: { cellWidth: 70, fontStyle: 'bold' },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 60, halign: 'right', fontStyle: 'bold' }
      },
      theme: 'plain'
    });

    yPosition = pdf.lastAutoTable.finalY + 10;

    // Horizontal line
    pdf.setLineWidth(0.5);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;

    // ===== INVOICE DETAILS TABLE =====
    if (invoices.length > 0) {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("Invoice Details", margin, yPosition);
      yPosition += 8;

      // Prepare table data
      const tableData = invoices.map(invoice => {
        const originalAmount = `${invoice.currency} ${(invoice.total || 0).toLocaleString("en-IN")}`;
        const totalINR = (invoice.totalINR || 0).toLocaleString("en-IN");
        
        // Calculate paid amount correctly based on status
        let paidAmountINR = 0;
        let remainingAmountINR = 0;
        
        if (invoice.status === "paid") {
          paidAmountINR = invoice.totalINR || 0;
          remainingAmountINR = 0;
        } else if (invoice.status === "partially_paid") {
          paidAmountINR = invoice.paidAmountINR || 0;
          remainingAmountINR = invoice.remainingAmountINR || 0;
        } else {
          paidAmountINR = 0;
          remainingAmountINR = invoice.totalINR || 0;
        }

        const paidAmount = Math.round(paidAmountINR).toLocaleString("en-IN");
        const remainingAmount = Math.round(remainingAmountINR).toLocaleString("en-IN");
        
        let statusDisplay = invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);
        if (invoice.status === "partially_paid") {
          statusDisplay = "Partially Paid";
        }

        return [
          invoice.invoiceNumber,
          new Date(invoice.date).toLocaleDateString("en-IN"),
          invoice.customerName.substring(0, 25),
          originalAmount,
          totalINR,
          paidAmount,
          remainingAmount,
          statusDisplay
        ];
      });

      pdf.autoTable({
        startY: yPosition,
        head: [["Invoice No", "Date", "Customer", "Original", "Total (INR)", "Paid (INR)", "Pending (INR)", "Status"]],
        body: tableData,
        margin: { left: margin, right: margin },
        styles: { 
          fontSize: 7.5, 
          cellPadding: 2.5,
          textColor: textColor,
          lineColor: [200, 200, 200],
          lineWidth: 0.1
        },
        headStyles: { 
          fillColor: [255, 255, 255],
          textColor: textColor,
          fontSize: 8,
          fontStyle: 'bold',
          lineWidth: 0.3,
          lineColor: [0, 0, 0]
        },
        columnStyles: {
          0: { cellWidth: 22 },
          1: { cellWidth: 18 },
          2: { cellWidth: 30 },
          3: { cellWidth: 24, halign: 'right' },
          4: { cellWidth: 22, halign: 'right' },
          5: { cellWidth: 22, halign: 'right' },
          6: { cellWidth: 22, halign: 'right' },
          7: { cellWidth: 20, halign: 'center' }
        },
        theme: 'grid',
        didDrawPage: function (data) {
          // Add page numbers
          pdf.setFontSize(8);
          pdf.setTextColor(100, 100, 100);
          pdf.text(
            `Page ${data.pageNumber}`,
            pageWidth / 2,
            pdf.internal.pageSize.getHeight() - 10,
            { align: "center" }
          );
        }
      });
    } else {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text("No invoices found for the selected filters.", margin, yPosition);
    }

    // ===== FOOTER =====
    const footerY = pdf.internal.pageSize.getHeight() - 15;
    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text(
      `Generated on ${new Date().toLocaleDateString("en-IN")} at ${new Date().toLocaleTimeString("en-IN")}`,
      pageWidth / 2,
      footerY,
      { align: "center" }
    );

    return pdf.output("arraybuffer");

  } catch (error) {
    console.error("Error generating PDF:", error);
    throw new Error(`PDF generation failed: ${error.message}`);
  }
};