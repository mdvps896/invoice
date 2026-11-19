// lib/excelGenerator.js
import ExcelJS from 'exceljs';

// Fetch exchange rates from API
const fetchExchangeRates = async () => {
  try {
    const response = await fetch("https://api.exchangerate-api.com/v4/latest/INR");

    if (!response.ok) {
      throw new Error("Failed to fetch exchange rates");
    }

    const data = await response.json();
    return data.rates;
  } catch (error) {
    console.error("Error fetching exchange rates:", error);
    return getFallbackRates();
  }
};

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

export const generateExcelReport = async (invoices, companySettings, filters, reportData) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Business Report');

    // Fetch exchange rates if not provided in reportData
    const exchangeRates = reportData?.exchangeRates || await fetchExchangeRates();

    // Use reportData values (already correctly calculated in export API)
    const totalInvoices = reportData?.totalInvoices || invoices.length;
    const paidInvoices = reportData?.paidInvoices || 0;
    const partiallyPaidInvoices = reportData?.partiallyPaidInvoices || 0;
    const pendingInvoices = reportData?.pendingInvoices || 0;
    const totalExpectedRevenue = reportData?.totalExpectedRevenue || 0;
    const totalPaidINR = reportData?.totalPaid || 0;
    const totalPendingINR = reportData?.totalPending || 0;

    // ===== HEADER SECTION =====
    let currentRow = 1;

    // Title
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    worksheet.getCell(`A${currentRow}`).value = 'BUSINESS REPORT';
    worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 18 };
    worksheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };
    currentRow += 2;

    // Company Information
    if (companySettings) {
      worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
      worksheet.getCell(`A${currentRow}`).value = companySettings.companyName || 'MD Consultancy';
      worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 14 };
      currentRow++;

      if (companySettings.address) {
        const addr = companySettings.address;
        let addressText = '';
        if (addr.street) addressText += addr.street + ', ';
        if (addr.city) addressText += addr.city + ', ';
        if (addr.state) addressText += addr.state + ' ';
        if (addr.pincode) addressText += addr.pincode;
        
        worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
        worksheet.getCell(`A${currentRow}`).value = addressText;
        currentRow++;
      }

      if (companySettings.phone) {
        worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
        worksheet.getCell(`A${currentRow}`).value = `Phone: ${companySettings.phone}`;
        currentRow++;
      }

      if (companySettings.email) {
        worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
        worksheet.getCell(`A${currentRow}`).value = `Email: ${companySettings.email}`;
        currentRow++;
      }

      if (companySettings.gstNumber) {
        worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
        worksheet.getCell(`A${currentRow}`).value = `GST: ${companySettings.gstNumber}`;
        currentRow++;
      }
    }

    currentRow += 2;

    // ===== FILTER INFORMATION =====
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    worksheet.getCell(`A${currentRow}`).value = 'Report Filters';
    worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 12 };
    currentRow++;

    let periodText = '';
    switch (filters.period) {
      case 'today': periodText = 'Today'; break;
      case 'last_week': periodText = 'Last Week'; break;
      case 'last_month': periodText = 'Last Month'; break;
      case 'last_3_months': periodText = 'Last 3 Months'; break;
      case 'last_6_months': periodText = 'Last 6 Months'; break;
      case 'this_year': periodText = 'This Year'; break;
      case 'last_year': periodText = 'Last Year'; break;
      case 'custom': 
        periodText = `Custom: ${filters.startDate} to ${filters.endDate}`;
        break;
      default: periodText = 'All Time';
    }

    worksheet.getCell(`A${currentRow}`).value = 'Period:';
    worksheet.getCell(`A${currentRow}`).font = { bold: true };
    worksheet.getCell(`B${currentRow}`).value = periodText;
    currentRow++;

    worksheet.getCell(`A${currentRow}`).value = 'Status:';
    worksheet.getCell(`A${currentRow}`).font = { bold: true };
    let statusText = 'All Status';
    if (filters.status === 'paid') statusText = 'Paid Only';
    else if (filters.status === 'pending') statusText = 'Pending Only';
    else if (filters.status === 'partially_paid') statusText = 'Partially Paid Only';
    worksheet.getCell(`B${currentRow}`).value = statusText;
    currentRow++;

    worksheet.getCell(`A${currentRow}`).value = 'Currency:';
    worksheet.getCell(`A${currentRow}`).font = { bold: true };
    worksheet.getCell(`B${currentRow}`).value = filters.currency === 'all' ? 'All Currencies' : filters.currency;
    currentRow += 2;

    // ===== FINANCIAL SUMMARY SECTION =====
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    worksheet.getCell(`A${currentRow}`).value = 'Financial Summary (All amounts in INR)';
    worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 12 };
    currentRow++;

    // Summary headers
    const summaryHeaders = ['Metric', 'Count', 'Amount (INR)'];
    worksheet.addRow(summaryHeaders);
    
    const summaryHeaderRow = worksheet.getRow(currentRow);
    summaryHeaderRow.font = { bold: true };
    summaryHeaderRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };
    currentRow++;

    // Summary data with corrected calculations
    const summaryData = [
      ['Total Invoices', totalInvoices, ''],
      ['Paid Invoices', paidInvoices, ''],
      ['Partially Paid Invoices', partiallyPaidInvoices, ''],
      ['Pending Invoices', pendingInvoices, ''],
      ['', '', ''],
      ['Expected Revenue (INR)', '', totalExpectedRevenue],
      ['Total Paid Amount (INR)', '', totalPaidINR],
      ['Total Pending Amount (INR)', '', totalPendingINR],
    ];

    summaryData.forEach(row => {
      const dataRow = worksheet.addRow(row);
      
      // Bold the metric names
      dataRow.getCell(1).font = { bold: true };
      
      // Format amount cells
      if (row[2] !== '') {
        dataRow.getCell(3).numFmt = '#,##0';
        dataRow.getCell(3).font = { bold: true };
      }
      
      // Center align count
      if (row[1] !== '') {
        dataRow.getCell(2).alignment = { horizontal: 'center' };
      }
    });

    currentRow += summaryData.length + 2;

    // ===== INVOICE DETAILS TABLE =====
    if (invoices.length > 0) {
      worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
      worksheet.getCell(`A${currentRow}`).value = 'Invoice Details';
      worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 12 };
      currentRow++;

      const headers = [
        'Invoice No', 
        'Date', 
        'Customer', 
        'Billing Type',
        'Original Amount',
        'Total (INR)',
        'Paid (INR)',
        'Pending (INR)',
        'Status'
      ];
      worksheet.addRow(headers);
      
      const headerRow = worksheet.getRow(currentRow);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
      };
      currentRow++;

      // Add invoice data
      invoices.forEach(invoice => {
        // Calculate paid and pending amounts
        let paidAmountINR = 0;
        let remainingAmountINR = 0;
        
        if (invoice.status === 'paid') {
          paidAmountINR = invoice.totalINR || 0;
          remainingAmountINR = 0;
        } else if (invoice.status === 'partially_paid') {
          paidAmountINR = invoice.paidAmountINR || 0;
          remainingAmountINR = invoice.remainingAmountINR || 0;
        } else {
          paidAmountINR = 0;
          remainingAmountINR = invoice.totalINR || 0;
        }

        const originalAmount = `${invoice.currency} ${(invoice.total || 0).toLocaleString('en-IN')}`;
        
        let statusDisplay = invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);
        if (invoice.status === 'partially_paid') {
          statusDisplay = 'Partially Paid';
        }

        const row = worksheet.addRow([
          invoice.invoiceNumber,
          new Date(invoice.date).toLocaleDateString('en-IN'),
          invoice.customerName,
          invoice.billingType.toUpperCase(),
          originalAmount,
          invoice.totalINR || 0,
          Math.round(paidAmountINR),
          Math.round(remainingAmountINR),
          statusDisplay
        ]);

        // Format INR amount columns
        row.getCell(6).numFmt = '#,##0';
        row.getCell(7).numFmt = '#,##0';
        row.getCell(8).numFmt = '#,##0';

        // Right align amounts
        row.getCell(6).alignment = { horizontal: 'right' };
        row.getCell(7).alignment = { horizontal: 'right' };
        row.getCell(8).alignment = { horizontal: 'right' };

        // Center align status
        row.getCell(9).alignment = { horizontal: 'center' };
      });

      // Auto-fit columns
      worksheet.columns = [
        { width: 15 }, // Invoice No
        { width: 12 }, // Date
        { width: 25 }, // Customer
        { width: 12 }, // Billing Type
        { width: 18 }, // Original Amount
        { width: 15 }, // Total (INR)
        { width: 15 }, // Paid (INR)
        { width: 15 }, // Pending (INR)
        { width: 15 }  // Status
      ];
    }

    // ===== FOOTER =====
    currentRow = worksheet.lastRow.number + 2;
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    worksheet.getCell(`A${currentRow}`).value = `Generated on ${new Date().toLocaleDateString('en-IN')} at ${new Date().toLocaleTimeString('en-IN')}`;
    worksheet.getCell(`A${currentRow}`).font = { italic: true, size: 9 };
    worksheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    // Generate the buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);

  } catch (error) {
    console.error('Error generating Excel report:', error);
    throw new Error(`Failed to generate Excel file: ${error.message}`);
  }
};