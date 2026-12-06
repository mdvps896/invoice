// lib/pdfGenerator.js
import jsPDF from "jspdf";

// SAFE CURRENCY SYMBOLS
const CURRENCY_SYMBOLS = {
  INR: "₹", // Indian Rupee - usually works
  USD: "$", // US Dollar - always works
  EUR: "€", // Euro - usually works
  GBP: "£", // British Pound - usually works
  JPY: "¥", // Japanese Yen - usually works
  AED: "AED", // UAE Dirham - use text instead of symbol
  SAR: "SAR", // Saudi Riyal - use text instead of symbol
  CAD: "C$", // Canadian Dollar - use C$ instead of special symbol
  AUD: "A$", // Australian Dollar - use A$ instead of special symbol
  CHF: "CHF", // Swiss Franc - use text
  CNY: "CN¥", // Chinese Yuan - use CN¥ instead of special symbol
  SGD: "S$", // Singapore Dollar - use S$
  QAR: "QAR", // Qatari Riyal - use text
  KRW: "₩", // South Korean Won - usually works
  THB: "THB", // Thai Baht - use text instead of ฿
  MYR: "MYR", // Malaysian Ringgit - use text instead of RM
  IDR: "IDR", // Indonesian Rupiah - use text instead of Rp
  PHP: "PHP", // Philippine Peso - use text instead of ₱
  VND: "VND", // Vietnamese Dong - use text instead of ₫
  BDT: "BDT", // Bangladeshi Taka - use text instead of ৳
  PKR: "PKR", // Pakistani Rupee - use text instead of ₨
  LKR: "LKR", // Sri Lankan Rupee - use text
  NPR: "NPR", // Nepalese Rupee - use text
  MMK: "MMK", // Myanmar Kyat - use text instead of K
  BRL: "BRL", // Brazilian Real - use text instead of R$
  RUB: "RUB", // Russian Ruble - use text instead of ₽
  ZAR: "ZAR", // South African Rand - use text instead of R
};
const CURRENCY_CODES = {
  INR: "INR",
  USD: "USD",
  EUR: "EUR",
  GBP: "GBP",
  JPY: "JPY",
  AED: "AED",
  SAR: "SAR",
  CAD: "CAD",
  AUD: "AUD",
  CHF: "CHF",
  CNY: "CNY",
  SGD: "SGD",
  QAR: "QAR",
  KRW: "KRW",
  THB: "THB",
  MYR: "MYR",
  IDR: "IDR",
  PHP: "PHP",
  VND: "VND",
  BDT: "BDT",
  PKR: "PKR",
  LKR: "LKR",
  NPR: "NPR",
  MMK: "MMK",
  BRL: "BRL",
  RUB: "RUB",
  ZAR: "ZAR",
};

// Fallback function for safe currency display
const getCurrencySymbol = (currency) => {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  return symbol + " "; // Add space after symbol
};

const getCurrencyDisplay = (currency, useSymbols = false) => {
  if (useSymbols) {
    const symbol = CURRENCY_SYMBOLS[currency];
    // Test if symbol is safe (basic Latin characters)
    if (symbol && /^[a-zA-Z0-9$€£¥₹₩\s]*$/.test(symbol)) {
      return symbol + " ";
    }
  }
  // Fallback to currency code
  return (CURRENCY_CODES[currency] || currency) + " ";
};

const CURRENCY_NAMES = {
  INR: { major: "Rupee", minor: "Paise", plural: "Rupees" },
  USD: { major: "Dollar", minor: "Cent", plural: "Dollars" },
  EUR: { major: "Euro", minor: "Cent", plural: "Euros" },
  GBP: { major: "Pound", minor: "Penny", plural: "Pounds" },
  JPY: { major: "Yen", minor: "Sen", plural: "Yen" },
  KRW: { major: "Won", minor: "Jeon", plural: "Won" },
  AED: { major: "Dirham", minor: "Fils", plural: "Dirhams" },
  SAR: { major: "Riyal", minor: "Halala", plural: "Riyals" },
  CAD: { major: "Dollar", minor: "Cent", plural: "Dollars" },
  AUD: { major: "Dollar", minor: "Cent", plural: "Dollars" },
  CHF: { major: "Franc", minor: "Rappen", plural: "Francs" },
  CNY: { major: "Yuan", minor: "Fen", plural: "Yuan" },
  SGD: { major: "Dollar", minor: "Cent", plural: "Dollars" },
  QAR: { major: "Riyal", minor: "Dirham", plural: "Riyals" },
  THB: { major: "Baht", minor: "Satang", plural: "Baht" },
  MYR: { major: "Ringgit", minor: "Sen", plural: "Ringgit" },
  IDR: { major: "Rupiah", minor: "Sen", plural: "Rupiah" },
  PHP: { major: "Peso", minor: "Centavo", plural: "Pesos" },
  VND: { major: "Dong", minor: "Hào", plural: "Dong" },
  BDT: { major: "Taka", minor: "Poisha", plural: "Taka" },
  PKR: { major: "Rupee", minor: "Paisa", plural: "Rupees" },
  LKR: { major: "Rupee", minor: "Cent", plural: "Rupees" },
  NPR: { major: "Rupee", minor: "Paisa", plural: "Rupees" },
  MMK: { major: "Kyat", minor: "Pya", plural: "Kyat" },
  BRL: { major: "Real", minor: "Centavo", plural: "Reais" },
  RUB: { major: "Ruble", minor: "Kopek", plural: "Rubles" },
  ZAR: { major: "Rand", minor: "Cent", plural: "Rand" },
};

// Convert number to words (Indian format)
const getCurrencyName = (currency, amount) => {
  const currencyInfo = CURRENCY_NAMES[currency] || {
    major: "Rupee",
    minor: "Cent",
    plural: "Rupees",
  };
  return amount === 1 ? currencyInfo.major : currencyInfo.plural;
};

// Convert number to words (Indian format)
const numberToWords = (num) => {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  if (num === 0) return "Zero";

  const convert = (n) => {
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100)
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    if (n < 1000)
      return (
        ones[Math.floor(n / 100)] +
        " Hundred" +
        (n % 100 ? " " + convert(n % 100) : "")
      );
    return "";
  };

  const crores = Math.floor(num / 10000000);
  const lakhs = Math.floor((num % 10000000) / 100000);
  const thousands = Math.floor((num % 100000) / 1000);
  const remainder = num % 1000;

  let result = "";
  if (crores) result += convert(crores) + " Crore ";
  if (lakhs) result += convert(lakhs) + " Lakh ";
  if (thousands) result += convert(thousands) + " Thousand ";
  if (remainder) result += convert(remainder);

  return result.trim();
};

// Updated function to generate amount in words with dynamic currency
const getAmountInWords = (amount, currency) => {
  const wholeAmount = Math.floor(amount);
  const decimalAmount = Math.round((amount - wholeAmount) * 100);

  const currencyName = getCurrencyName(currency, wholeAmount);

  let words = numberToWords(wholeAmount);

  if (decimalAmount > 0) {
    const currencyInfo = CURRENCY_NAMES[currency] || {
      major: "Rupee",
      minor: "Cent",
      plural: "Rupees",
    };
    words += ` ${currencyName} and ${numberToWords(decimalAmount)} ${
      decimalAmount === 1 ? currencyInfo.minor : currencyInfo.minor + "s"
    }`;
  } else {
    words += ` ${currencyName}`;
  }

  return words;
};

// Helper to safely get numeric value from MongoDB format
const getNumber = (val) => {
  if (typeof val === "number") return val;
  if (val && typeof val === "object" && val.$numberInt)
    return parseInt(val.$numberInt);
  if (val && typeof val === "object" && val.$numberLong)
    return parseInt(val.$numberLong);
  if (val && typeof val === "object" && val.$numberDouble)
    return parseFloat(val.$numberDouble);
  return parseFloat(val) || 0;
};

// Helper to safely get string value from MongoDB format
const getString = (val) => {
  if (typeof val === "string") return val;
  if (val && typeof val === "object" && val.$oid) return val.$oid;
  return String(val || "");
};

// Format date properly
const formatDate = (date) => {
  if (!date) return "";
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

// Helper function to safely get image URL from settings
const getImageUrl = (imageData) => {
  if (!imageData) return null;
  if (typeof imageData === "string") return imageData; // Backward compatibility
  if (imageData.url) return imageData.url; // New Cloudinary structure
  return null;
};

export const generateInvoicePDF = async (invoiceData, companySettings) => {
  console.log("Invoice Data:", invoiceData);
  console.log("Invoice Number:", invoiceData.invoiceNumber);
  console.log(
    "PDF Options - QR Code:",
    invoiceData.includeQrCode,
    "Stamp:",
    invoiceData.includeStamp,
    "Banner:",
    invoiceData.includeBanner
  );

  // Log settings structure for debugging
  console.log("Company Settings Structure:", {
    hasLogo: !!companySettings.logo,
    hasStamp: !!companySettings.stamp,
    hasQrCode: !!companySettings.qrCode,
    logoType: typeof companySettings.logo,
    stampType: typeof companySettings.stamp,
    qrCodeType: typeof companySettings.qrCode,
    logoUrl: getImageUrl(companySettings.logo),
    stampUrl: getImageUrl(companySettings.stamp),
    qrCodeUrl: getImageUrl(companySettings.qrCode),
  });

  const pdf = new jsPDF("p", "mm", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // REDUCED MARGINS: from 15mm to 10mm
  const margin = 10;
  let yPosition = margin;

  // Color scheme
  const headerBg = [230, 230, 250]; // Light lavender
  const darkText = [0, 0, 0]; // Black
  const borderColor = [100, 100, 100]; // Gray borders

  // Helper: Draw bordered box
  const drawBox = (x, y, w, h, fill = false, fillColor = [255, 255, 255]) => {
    pdf.setDrawColor(...borderColor);
    pdf.setLineWidth(0.3);
    if (fill) {
      pdf.setFillColor(...fillColor);
      pdf.rect(x, y, w, h, "FD");
    } else {
      pdf.rect(x, y, w, h);
    }
  };

  // Helper function to format payment method
  const formatPaymentMethod = (method) => {
    if (!method) return "";
    return method
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // ===== 1. BANNER SECTION (REPLACES COMPANY INFO) =====
  const logoUrl = getImageUrl(companySettings.logo);
  if (logoUrl && invoiceData.includeBanner) {
    try {
      console.log("Adding banner to PDF from URL:", logoUrl);

      // Add banner where company info would be (with margins)
      const bannerHeight = 40; // Optimal height for banner
      const bannerWidth = pageWidth - 2 * margin; // Full width within REDUCED margins

      // Add the banner image
      pdf.addImage(
        logoUrl,
        "PNG",
        margin, // Use REDUCED margins
        yPosition,
        bannerWidth,
        bannerHeight,
        undefined,
        "FAST"
      );

      // Add a subtle border around the banner
      pdf.setDrawColor(200, 200, 200);
      pdf.setLineWidth(0.5);
      pdf.rect(margin, yPosition, bannerWidth, bannerHeight);

      yPosition += bannerHeight + 2; // Reduced space after banner
    } catch (error) {
      console.error("Error adding banner:", error);
      // If banner fails, fall back to company info
      showCompanyInfoFallback();
    }
  } else {
    // Show company info if no banner
    showCompanyInfoFallback();
  }

  function showCompanyInfoFallback() {
    const headerHeight = 35;
    drawBox(
      margin,
      yPosition,
      pageWidth - 2 * margin,
      headerHeight,
      true,
      headerBg
    );

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.setTextColor(...darkText);
    pdf.text(
      companySettings.companyName || "Company Name",
      margin + 5,
      yPosition + 10
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);

    // Company contact info
    let infoY = yPosition + 16;
    if (companySettings.phone) {
      pdf.text(`Phone: ${companySettings.phone}`, margin + 5, infoY);
      infoY += 4;
    }
    if (companySettings.email) {
      pdf.text(`Email: ${companySettings.email}`, margin + 5, infoY);
      infoY += 4;
    }
    if (companySettings.gstNumber) {
      pdf.text(`GST: ${companySettings.gstNumber}`, margin + 5, infoY);
    }

    yPosition += headerHeight + 2; // Reduced space
  }

  // ===== 2. INVOICE DETAILS ROW =====
  const detailsHeight = 15;
  const status = getString(invoiceData.status) || "pending";

  // Enhanced due date check - Only show due date for pending invoices
  const showDueDate =
    (status === "pending" || status === "partially_paid") &&
    invoiceData.dueDate &&
    invoiceData.dueDate !== "" &&
    invoiceData.dueDate !== "undefined" &&
    invoiceData.dueDate !== "null";

  // Show payment method for paid invoices
  const showPaymentMethod = status === "paid" && invoiceData.paymentMethod;

  // Calculate number of columns
  let numColumns = 3; // Minimum: Invoice No + Date + Status
  if (showDueDate || showPaymentMethod) {
    numColumns = 4; // Add Due Date or Payment Method
  }

  const colWidth = (pageWidth - 2 * margin) / numColumns;

  drawBox(margin, yPosition, pageWidth - 2 * margin, detailsHeight);

  // Invoice Number
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("Invoice No.", margin + 3, yPosition + 6);
  pdf.setFont("helvetica", "normal");
  pdf.text(getString(invoiceData.invoiceNumber), margin + 3, yPosition + 11);

  // First vertical divider
  pdf.line(
    margin + colWidth,
    yPosition,
    margin + colWidth,
    yPosition + detailsHeight
  );

  // Invoice Date
  pdf.setFont("helvetica", "bold");
  pdf.text("Invoice Date", margin + colWidth + 3, yPosition + 6);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatDate(invoiceData.date), margin + colWidth + 3, yPosition + 11);

  // Second vertical divider
  pdf.line(
    margin + 2 * colWidth,
    yPosition,
    margin + 2 * colWidth,
    yPosition + detailsHeight
  );

  // Invoice Status
  pdf.setFont("helvetica", "bold");
  pdf.text("Status", margin + 2 * colWidth + 3, yPosition + 6);
  pdf.setFont("helvetica", "normal");
  const statusText = status.charAt(0).toUpperCase() + status.slice(1);
  pdf.text(statusText, margin + 2 * colWidth + 3, yPosition + 11);

  // Due Date (show only for pending invoices with due date)
  if (showDueDate) {
    // Third vertical divider
    pdf.line(
      margin + 3 * colWidth,
      yPosition,
      margin + 3 * colWidth,
      yPosition + detailsHeight
    );

    pdf.setFont("helvetica", "bold");
    pdf.text("Due Date", margin + 3 * colWidth + 3, yPosition + 6);
    pdf.setFont("helvetica", "normal");
    pdf.text(
      formatDate(invoiceData.dueDate),
      margin + 3 * colWidth + 3,
      yPosition + 11
    );
  }

  // Payment Method for paid invoices (with text wrapping)
  if (showPaymentMethod) {
    // Third vertical divider
    pdf.line(
      margin + 3 * colWidth,
      yPosition,
      margin + 3 * colWidth,
      yPosition + detailsHeight
    );

    pdf.setFont("helvetica", "bold");
    pdf.text("Payment Method", margin + 3 * colWidth + 3, yPosition + 6);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8); // Smaller font for longer text

    const paymentMethod = getString(invoiceData.paymentMethod);
    const formattedPaymentMethod = formatPaymentMethod(paymentMethod);

    // Split long payment method names
    const paymentLines = pdf.splitTextToSize(
      formattedPaymentMethod,
      colWidth - 6
    );

    if (paymentLines.length === 1) {
      pdf.text(paymentLines[0], margin + 3 * colWidth + 3, yPosition + 11);
    } else {
      pdf.text(paymentLines[0], margin + 3 * colWidth + 3, yPosition + 9);
      pdf.text(paymentLines[1], margin + 3 * colWidth + 3, yPosition + 12);
    }
  }

  yPosition += detailsHeight + 2; // Reduced space

  // ===== 3. BILL TO SECTION =====
  const billToHeight = 35;
  drawBox(margin, yPosition, pageWidth - 2 * margin, billToHeight);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("BILL TO", margin + 3, yPosition + 6);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text(getString(invoiceData.customerName), margin + 3, yPosition + 12);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  let billToY = yPosition + 17;

  // Display customer email if available
  if (invoiceData.customerEmail) {
    pdf.text(
      `Email: ${getString(invoiceData.customerEmail)}`,
      margin + 3,
      billToY
    );
    billToY += 4; // Reduced space
  }

  // Display customer phone if available (with country code)
  if (invoiceData.customerPhone) {
    const phoneCode = getString(invoiceData.customerPhoneCode) || "+91";
    const phoneNumber = getString(invoiceData.customerPhone);
    pdf.text(`Phone: ${phoneCode} ${phoneNumber}`, margin + 3, billToY);
    billToY += 4; // Reduced space
  }

  // Display customer country if available
  if (invoiceData.customerCountry && invoiceData.customerCountry !== "India") {
    pdf.text(
      `Country: ${getString(invoiceData.customerCountry)}`,
      margin + 3,
      billToY
    );
    billToY += 4; // Reduced space
  }

  // Display customer address if available
  if (invoiceData.customerAddress) {
    const custAddrText = `Address: ${getString(invoiceData.customerAddress)}`;
    const custAddrLines = pdf.splitTextToSize(
      custAddrText,
      pageWidth - 2 * margin - 10
    );
    pdf.text(custAddrLines, margin + 3, billToY);
    billToY += custAddrLines.length * 3; // Reduced space
  }

  yPosition += billToHeight + 2; // Reduced space

  // ===== 4. ITEMS TABLE WITH SAC NUMBER AND PAYMENT COLUMNS =====
  // Updated Column positions with SAC Number column - PROPERLY CALCULATED

  const availableWidth = pageWidth - 2 * margin; // 210 - 20 = 190mm

  // Define column widths more conservatively to fit within page
  const colNoW = 12; // Serial number
  const colServicesW = 40; // Services description
  const colSacW = 18; // SAC Number
  const colQtyW = 12; // Quantity
  const colPriceW = 22; // Price
  const colDiscountW = 20; // Discount
  const colPaymentDateW = 22; // Payment Date
  const colPaymentMethodW = 25; // Payment Method
  const colTotalW = 25; // Total amount

  // Calculate total width of all columns
  const totalColumnsWidth =
    colNoW +
    colServicesW +
    colSacW +
    colQtyW +
    colPriceW +
    colDiscountW +
    colPaymentDateW +
    colPaymentMethodW +
    colTotalW;

  // Check if columns fit within available width, adjust if necessary
  let scaleFactor = 1;
  if (totalColumnsWidth > availableWidth) {
    scaleFactor = availableWidth / totalColumnsWidth;
    console.log(`Columns need scaling. Factor: ${scaleFactor.toFixed(2)}`);
  }

  // Apply scaling factor if needed and calculate final positions
  const colNo = margin;
  const colServices = colNo + colNoW * scaleFactor;
  const colSac = colServices + colServicesW * scaleFactor;
  const colQty = colSac + colSacW * scaleFactor;
  const colPrice = colQty + colQtyW * scaleFactor;
  const colDiscount = colPrice + colPriceW * scaleFactor;
  const colPaymentDate = colDiscount + colDiscountW * scaleFactor;
  const colPaymentMethod = colPaymentDate + colPaymentDateW * scaleFactor;
  const colTotal = colPaymentMethod + colPaymentMethodW * scaleFactor;

  // Table header - UPDATED WITH SAC NUMBER COLUMN
  drawBox(margin, yPosition, pageWidth - 2 * margin, 10, true, headerBg);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.5); // Smaller font for header to fit
  pdf.text("No.", colNo + (colNoW * scaleFactor) / 2, yPosition + 7, {
    align: "center",
  });
  pdf.text("SERVICES", colServices + 3, yPosition + 7);
  pdf.text("SAC", colSac + (colSacW * scaleFactor) / 2, yPosition + 7, {
    align: "center",
  });
  pdf.text("QTY", colQty + (colQtyW * scaleFactor) / 2, yPosition + 7, {
    align: "center",
  });
  pdf.text("PRICE", colPrice + 3, yPosition + 7);
  pdf.text(
    "DISCOUNT",
    colDiscount + (colDiscountW * scaleFactor) / 2,
    yPosition + 7,
    {
      align: "center",
    }
  );
  pdf.text(
    "PAY DATE",
    colPaymentDate + (colPaymentDateW * scaleFactor) / 2,
    yPosition + 7,
    {
      align: "center",
    }
  );
  pdf.text(
    "PAY METHOD",
    colPaymentMethod + (colPaymentMethodW * scaleFactor) / 2,
    yPosition + 7,
    {
      align: "center",
    }
  );
  pdf.text("TOTAL", colTotal + 3, yPosition + 7);

  // Vertical lines in header
  pdf.line(colServices, yPosition, colServices, yPosition + 10);
  pdf.line(colSac, yPosition, colSac, yPosition + 10);
  pdf.line(colQty, yPosition, colQty, yPosition + 10);
  pdf.line(colPrice, yPosition, colPrice, yPosition + 10);
  pdf.line(colDiscount, yPosition, colDiscount, yPosition + 10);
  pdf.line(colPaymentDate, yPosition, colPaymentDate, yPosition + 10);
  pdf.line(colPaymentMethod, yPosition, colPaymentMethod, yPosition + 10);
  pdf.line(colTotal, yPosition, colTotal, yPosition + 10);

  yPosition += 10;

  // Table rows
  const currency = getString(invoiceData.currency) || "INR";
  const currencyDisplay = getCurrencyDisplay(currency, false);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.5); // Smaller font for item rows

  const items = invoiceData.items || [];
  let calculatedSubtotal = 0;
  let totalDiscountAmount = 0;

  // FIXED: Function to calculate dynamic row height
  const calculateRowHeight = (pdf, description, paymentMethod, maxWidths) => {
    const { servicesWidth, paymentMethodWidth } = maxWidths;

    // Split description into lines
    const descLines = pdf.splitTextToSize(description, servicesWidth);
    const descHeight = descLines.length * 3; // 3mm per line

    // Split payment method into lines (if exists)
    let paymentMethodHeight = 3; // Default height for "-"
    if (paymentMethod) {
      const paymentMethodText = formatPaymentMethod(paymentMethod);
      const paymentMethodLines = pdf.splitTextToSize(
        paymentMethodText,
        paymentMethodWidth
      );
      paymentMethodHeight = paymentMethodLines.length * 3;
    }

    // Return the maximum height needed among all columns
    return Math.max(10, descHeight, paymentMethodHeight);
  };

  items.forEach((item, i) => {
    // Safely extract values - INCLUDING SAC NUMBER
    const description = getString(item.description) || `Item ${i + 1}`;
    const sacNumber = getString(item.sacNumber) || "";
    const quantity = getNumber(item.quantity);
    const rate = getNumber(item.rate);
    const discount = getNumber(item.discount) || 0;
    const amount = getNumber(item.amount);
    const paymentDate = item.paymentDate;
    const paymentMethod = item.paymentMethod;

    totalDiscountAmount += discount;
    calculatedSubtotal += amount;

    // Calculate dynamic row height
    const maxWidths = {
      servicesWidth: colServicesW * scaleFactor - 6,
      paymentMethodWidth: colPaymentMethodW * scaleFactor - 4,
    };

    const rowHeight = calculateRowHeight(
      pdf,
      description,
      paymentMethod,
      maxWidths
    );

    // Check if we need a new page before adding this item
    if (yPosition + rowHeight > pageHeight - 50) {
      pdf.addPage();
      yPosition = margin;

      // Redraw table header on new page
      drawBox(margin, yPosition, pageWidth - 2 * margin, 10, true, headerBg);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      pdf.text("No.", colNo + (colNoW * scaleFactor) / 2, yPosition + 7, {
        align: "center",
      });
      pdf.text("SERVICES", colServices + 3, yPosition + 7);
      pdf.text("SAC", colSac + (colSacW * scaleFactor) / 2, yPosition + 7, {
        align: "center",
      });
      pdf.text("QTY", colQty + (colQtyW * scaleFactor) / 2, yPosition + 7, {
        align: "center",
      });
      pdf.text("PRICE", colPrice + 3, yPosition + 7);
      pdf.text(
        "DISCOUNT",
        colDiscount + (colDiscountW * scaleFactor) / 2,
        yPosition + 7,
        {
          align: "center",
        }
      );
      pdf.text(
        "PAY DATE",
        colPaymentDate + (colPaymentDateW * scaleFactor) / 2,
        yPosition + 7,
        {
          align: "center",
        }
      );
      pdf.text(
        "PAY METHOD",
        colPaymentMethod + (colPaymentMethodW * scaleFactor) / 2,
        yPosition + 7,
        {
          align: "center",
        }
      );
      pdf.text("TOTAL", colTotal + 3, yPosition + 7);

      // Vertical lines in header
      pdf.line(colServices, yPosition, colServices, yPosition + 10);
      pdf.line(colSac, yPosition, colSac, yPosition + 10);
      pdf.line(colQty, yPosition, colQty, yPosition + 10);
      pdf.line(colPrice, yPosition, colPrice, yPosition + 10);
      pdf.line(colDiscount, yPosition, colDiscount, yPosition + 10);
      pdf.line(colPaymentDate, yPosition, colPaymentDate, yPosition + 10);
      pdf.line(colPaymentMethod, yPosition, colPaymentMethod, yPosition + 10);
      pdf.line(colTotal, yPosition, colTotal, yPosition + 10);

      yPosition += 10;
    }

    drawBox(margin, yPosition, pageWidth - 2 * margin, rowHeight);

    // Vertical lines - extend to the full row height
    pdf.line(colServices, yPosition, colServices, yPosition + rowHeight);
    pdf.line(colSac, yPosition, colSac, yPosition + rowHeight);
    pdf.line(colQty, yPosition, colQty, yPosition + rowHeight);
    pdf.line(colPrice, yPosition, colPrice, yPosition + rowHeight);
    pdf.line(colDiscount, yPosition, colDiscount, yPosition + rowHeight);
    pdf.line(colPaymentDate, yPosition, colPaymentDate, yPosition + rowHeight);
    pdf.line(
      colPaymentMethod,
      yPosition,
      colPaymentMethod,
      yPosition + rowHeight
    );
    pdf.line(colTotal, yPosition, colTotal, yPosition + rowHeight);

    // Content
    pdf.setTextColor(...darkText);

    // Split description into lines for multi-line text
    const descLines = pdf.splitTextToSize(description, maxWidths.servicesWidth);

    // Calculate starting Y position for text in this row (centered vertically)
    const textStartY =
      yPosition + rowHeight / 2 - (descLines.length * 3) / 2 + 3;

    // Serial number
    pdf.text(
      (i + 1).toString(),
      colNo + (colNoW * scaleFactor) / 2,
      yPosition + rowHeight / 2 + 1.5,
      {
        align: "center",
      }
    );

    // Description (multi-line support)
    pdf.text(descLines, colServices + 3, textStartY);

    // SAC Number
    pdf.text(
      sacNumber || "-",
      colSac + (colSacW * scaleFactor) / 2,
      yPosition + rowHeight / 2 + 1.5,
      {
        align: "center",
      }
    );

    // Quantity
    pdf.text(
      quantity.toString(),
      colQty + (colQtyW * scaleFactor) / 2,
      yPosition + rowHeight / 2 + 1.5,
      {
        align: "center",
      }
    );

    // Rate
    pdf.text(
      `${currencyDisplay}${rate.toFixed(2)}`,
      colPrice + 3,
      yPosition + rowHeight / 2 + 1.5
    );

    // Discount
    pdf.text(
      discount > 0 ? `${currencyDisplay}${discount.toFixed(2)}` : "-",
      colDiscount + (colDiscountW * scaleFactor) / 2,
      yPosition + rowHeight / 2 + 1.5,
      { align: "center" }
    );

    // Payment Date
    if (paymentDate) {
      const formattedPaymentDate = formatDate(paymentDate);
      pdf.text(
        formattedPaymentDate,
        colPaymentDate + (colPaymentDateW * scaleFactor) / 2,
        yPosition + rowHeight / 2 + 1.5,
        { align: "center" }
      );
    } else {
      pdf.text(
        "-",
        colPaymentDate + (colPaymentDateW * scaleFactor) / 2,
        yPosition + rowHeight / 2 + 1.5,
        {
          align: "center",
        }
      );
    }

    // Payment Method (with multi-line support)
    if (paymentMethod) {
      const formattedPaymentMethod = formatPaymentMethod(paymentMethod);
      const methodLines = pdf.splitTextToSize(
        formattedPaymentMethod,
        maxWidths.paymentMethodWidth
      );
      const methodStartY =
        yPosition + rowHeight / 2 - (methodLines.length * 3) / 2 + 3;
      pdf.text(methodLines, colPaymentMethod + 2, methodStartY);
    } else {
      pdf.text(
        "-",
        colPaymentMethod + (colPaymentMethodW * scaleFactor) / 2,
        yPosition + rowHeight / 2 + 1.5,
        {
          align: "center",
        }
      );
    }

    // Amount
    pdf.setFont("helvetica", "bold");
    pdf.text(
      `${currencyDisplay}${amount.toFixed(2)}`,
      colTotal + 3,
      yPosition + rowHeight / 2 + 1.5
    );
    pdf.setFont("helvetica", "normal");

    yPosition += rowHeight;
  });

  // ----- totals values (shared by both layouts)
  const subtotal = getNumber(invoiceData.subtotal) || calculatedSubtotal;
  const isGST = invoiceData.billingType === "gst";
  const taxAmount = getNumber(invoiceData.taxAmount);
  const taxRate = getNumber(invoiceData.taxRate);
  const totalAmt = getNumber(invoiceData.total) || subtotal + taxAmount;
  const paidAmount = getNumber(invoiceData.paidAmount) || 0;
  const remainingAmount = getNumber(invoiceData.remainingAmount) || 0;

  // Services that have payments recorded (Pay button) -> history is printed
  // on the left, the totals move to the right (like a payment-history invoice)
  const historyItems = (invoiceData.items || []).filter(
    (it) => Array.isArray(it.history) && it.history.length > 0
  );

  if (historyItems.length > 0) {
    const green = [0, 128, 0];
    const red = [200, 0, 0];
    const gap = 4;
    const fullW = pageWidth - 2 * margin;
    const rightW = 80;
    const leftW = fullW - rightW - gap;
    const leftX = margin;
    const rightX = margin + leftW + gap;
    const methodText = (m) =>
      (m || "-").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

    // right side: totals rows
    const rows = [
      { label: "SUBTOTAL", value: `${currencyDisplay} ${subtotal.toFixed(2)}`, h: 9 },
    ];
    if (totalDiscountAmount > 0) {
      rows.push({ label: "Discount", value: `-${currencyDisplay} ${totalDiscountAmount.toFixed(2)}`, h: 9 });
    }
    if (isGST && taxAmount > 0) {
      rows.push({ label: `Tax (${taxRate}%)`, value: `${currencyDisplay} ${taxAmount.toFixed(2)}`, h: 9 });
    }
    rows.push({ label: "GRAND TOTAL", value: `${currencyDisplay} ${totalAmt.toFixed(2)}`, h: 11, fill: headerBg, size: 9 });
    if (paidAmount > 0) {
      rows.push({ label: "AMOUNT PAID", value: `${currencyDisplay} ${paidAmount.toFixed(2)}`, h: 9, color: green });
    }
    if (status !== "paid" && remainingAmount > 0) {
      rows.push({ label: "BALANCE DUE", value: `${currencyDisplay} ${remainingAmount.toFixed(2)}`, h: 9, color: red });
    }
    const rightH = rows.reduce((sum, r) => sum + r.h, 0);

    // left side: payment history, one block per service
    const nameH = 6;
    const headH = 6;
    const lineH = 5.2;
    const totH = 6;
    const groupGap = 4;
    const titleH = 9;
    const nameLines = (it) =>
      pdf.splitTextToSize(String(it.description || "Service"), leftW - 8);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    const leftH =
      titleH +
      historyItems.reduce(
        (sum, it) =>
          sum +
          nameLines(it).length * 4 +
          2 +
          headH +
          it.history.length * lineH +
          totH +
          groupGap,
        0
      );

    const sectionGap = 6; // space between the items table and this section
    const blockH = Math.max(leftH, rightH);
    if (yPosition + sectionGap + blockH > pageHeight - margin) {
      pdf.addPage();
      yPosition = margin - sectionGap;
    }
    yPosition += sectionGap;
    const top = yPosition;

    // --- right totals
    let ry = top;
    rows.forEach((r) => {
      drawBox(rightX, ry, rightW, r.h, !!r.fill, r.fill || [255, 255, 255]);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(r.size || 8);
      pdf.setTextColor(...(r.color || darkText));
      pdf.text(r.label, rightX + 3, ry + r.h / 2 + 1.5);
      pdf.text(r.value, rightX + rightW - 3, ry + r.h / 2 + 1.5, { align: "right" });
      ry += r.h;
    });
    pdf.setTextColor(...darkText);

    // --- left history
    drawBox(leftX, top, leftW, blockH);
    let ly = top + 6;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text("PAYMENT HISTORY", leftX + 3, ly);
    ly += titleH - 6;

    const cNo = leftX + 3;
    const cDate = leftX + 13;
    const cType = leftX + 45;
    const cAmt = leftX + leftW - 3;

    historyItems.forEach((it) => {
      // service name
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      const lines = nameLines(it);
      lines.forEach((ln, k) => pdf.text(ln, leftX + 3, ly + 3 + k * 4));
      ly += lines.length * 4 + 2;

      // table head
      pdf.setFillColor(...headerBg);
      pdf.rect(leftX + 2, ly, leftW - 4, headH, "F");
      pdf.setFontSize(7.5);
      pdf.text("#", cNo, ly + 4.2);
      pdf.text("Date", cDate, ly + 4.2);
      pdf.text("Type", cType, ly + 4.2);
      pdf.text("Amount", cAmt, ly + 4.2, { align: "right" });
      ly += headH;

      // rows
      pdf.setFont("helvetica", "normal");
      it.history.forEach((h, k) => {
        pdf.text(String(k + 1), cNo, ly + 3.8);
        pdf.text(h.date ? formatDate(h.date) : "-", cDate, ly + 3.8);
        pdf.text(methodText(h.method), cType, ly + 3.8);
        pdf.text(
          `${currencyDisplay} ${getNumber(h.amount).toFixed(2)}`,
          cAmt,
          ly + 3.8,
          { align: "right" }
        );
        ly += lineH;
      });

      // total paid for this service
      pdf.setDrawColor(...borderColor);
      pdf.setLineWidth(0.2);
      pdf.line(leftX + 2, ly, leftX + leftW - 2, ly);
      pdf.setFont("helvetica", "bold");
      pdf.text("Total Paid:", cType + 18, ly + 4.2, { align: "right" });
      pdf.text(
        `${currencyDisplay} ${getNumber(it.paidAmount).toFixed(2)}`,
        cAmt,
        ly + 4.2,
        { align: "right" }
      );
      ly += totH + groupGap;
    });

    pdf.setFont("helvetica", "normal");
    yPosition = top + blockH;
  } else {
  // Also update the totals section to use the scaled column positions:
  // ===== TOTAL row - MOVE LABELS TO SERVICES COLUMN =====
  const totalRowHeight = 10;
  drawBox(
    margin,
    yPosition,
    pageWidth - 2 * margin,
    totalRowHeight,
    true,
    headerBg
  );

  // Update vertical lines
  pdf.line(colServices, yPosition, colServices, yPosition + totalRowHeight);
  pdf.line(colSac, yPosition, colSac, yPosition + totalRowHeight);
  pdf.line(colQty, yPosition, colQty, yPosition + totalRowHeight);
  pdf.line(colPrice, yPosition, colPrice, yPosition + totalRowHeight);
  pdf.line(colDiscount, yPosition, colDiscount, yPosition + totalRowHeight);
  pdf.line(
    colPaymentDate,
    yPosition,
    colPaymentDate,
    yPosition + totalRowHeight
  );
  pdf.line(
    colPaymentMethod,
    yPosition,
    colPaymentMethod,
    yPosition + totalRowHeight
  );
  pdf.line(colTotal, yPosition, colTotal, yPosition + totalRowHeight);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8); // Reduced font size
  // MOVE to Services column (right aligned within Services column)
  pdf.text(
    "SUBTOTAL",
    colServices + colServicesW * scaleFactor - 5,
    yPosition + 7,
    {
      align: "right",
    }
  );

  pdf.text(
    `${currencyDisplay}${subtotal.toFixed(2)}`,
    colTotal + 3,
    yPosition + 7
  );

  yPosition += totalRowHeight;

  // ===== DISCOUNT ROW =====
  if (totalDiscountAmount > 0) {
    const discountRowHeight = 10;
    drawBox(margin, yPosition, pageWidth - 2 * margin, discountRowHeight);

    pdf.line(
      colServices,
      yPosition,
      colServices,
      yPosition + discountRowHeight
    );
    pdf.line(colSac, yPosition, colSac, yPosition + discountRowHeight);
    pdf.line(colQty, yPosition, colQty, yPosition + discountRowHeight);
    pdf.line(colPrice, yPosition, colPrice, yPosition + discountRowHeight);
    pdf.line(
      colDiscount,
      yPosition,
      colDiscount,
      yPosition + discountRowHeight
    );
    pdf.line(
      colPaymentDate,
      yPosition,
      colPaymentDate,
      yPosition + discountRowHeight
    );
    pdf.line(
      colPaymentMethod,
      yPosition,
      colPaymentMethod,
      yPosition + discountRowHeight
    );
    pdf.line(colTotal, yPosition, colTotal, yPosition + discountRowHeight);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    // MOVE to Services column
    pdf.text("Discount", colServices + colServicesW - 5, yPosition + 7, {
      align: "right",
    });
    pdf.text(
      `-${currencyDisplay} ${totalDiscountAmount.toFixed(2)}`,
      colTotal + 3,
      yPosition + 7
    );

    yPosition += discountRowHeight;
  }

  // ===== TAX ROW =====

  if (isGST && taxAmount > 0) {
    const taxRowHeight = 10;
    drawBox(margin, yPosition, pageWidth - 2 * margin, taxRowHeight);

    pdf.line(colServices, yPosition, colServices, yPosition + taxRowHeight);
    pdf.line(colSac, yPosition, colSac, yPosition + taxRowHeight);
    pdf.line(colQty, yPosition, colQty, yPosition + taxRowHeight);
    pdf.line(colPrice, yPosition, colPrice, yPosition + taxRowHeight);
    pdf.line(colDiscount, yPosition, colDiscount, yPosition + taxRowHeight);
    pdf.line(
      colPaymentDate,
      yPosition,
      colPaymentDate,
      yPosition + taxRowHeight
    );
    pdf.line(
      colPaymentMethod,
      yPosition,
      colPaymentMethod,
      yPosition + taxRowHeight
    );
    pdf.line(colTotal, yPosition, colTotal, yPosition + taxRowHeight);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    // MOVE to Services column
    pdf.text(
      `Tax (${taxRate}%)`,
      colServices + colServicesW - 5,
      yPosition + 7,
      {
        align: "right",
      }
    );
    pdf.text(
      `${currencyDisplay} ${taxAmount.toFixed(2)}`,
      colTotal + 3,
      yPosition + 7
    );

    yPosition += taxRowHeight;
  }

  // ===== GRAND TOTAL ROW =====
  const grandTotalHeight = 12;
  drawBox(
    margin,
    yPosition,
    pageWidth - 2 * margin,
    grandTotalHeight,
    true,
    headerBg
  );

  pdf.line(colServices, yPosition, colServices, yPosition + grandTotalHeight);
  pdf.line(colSac, yPosition, colSac, yPosition + grandTotalHeight);
  pdf.line(colQty, yPosition, colQty, yPosition + grandTotalHeight);
  pdf.line(colPrice, yPosition, colPrice, yPosition + grandTotalHeight);
  pdf.line(colDiscount, yPosition, colDiscount, yPosition + grandTotalHeight);
  pdf.line(
    colPaymentDate,
    yPosition,
    colPaymentDate,
    yPosition + grandTotalHeight
  );
  pdf.line(
    colPaymentMethod,
    yPosition,
    colPaymentMethod,
    yPosition + grandTotalHeight
  );
  pdf.line(colTotal, yPosition, colTotal, yPosition + grandTotalHeight);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  // MOVE to Services column
  pdf.text("GRAND TOTAL", colServices + colServicesW - 5, yPosition + 8, {
    align: "right",
  });

  pdf.text(
    `${currencyDisplay} ${totalAmt.toFixed(2)}`,
    colTotal + 3,
    yPosition + 8
  );

  yPosition += grandTotalHeight;

  // ===== AMOUNT PAID ROW =====

  if (paidAmount > 0) {
    const paidRowHeight = 10;
    drawBox(margin, yPosition, pageWidth - 2 * margin, paidRowHeight);

    pdf.line(colServices, yPosition, colServices, yPosition + paidRowHeight);
    pdf.line(colSac, yPosition, colSac, yPosition + paidRowHeight);
    pdf.line(colQty, yPosition, colQty, yPosition + paidRowHeight);
    pdf.line(colPrice, yPosition, colPrice, yPosition + paidRowHeight);
    pdf.line(colDiscount, yPosition, colDiscount, yPosition + paidRowHeight);
    pdf.line(
      colPaymentDate,
      yPosition,
      colPaymentDate,
      yPosition + paidRowHeight
    );
    pdf.line(
      colPaymentMethod,
      yPosition,
      colPaymentMethod,
      yPosition + paidRowHeight
    );
    pdf.line(colTotal, yPosition, colTotal, yPosition + paidRowHeight);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(0, 128, 0); // Green color for paid amount
    // MOVE to Services column
    pdf.text("AMOUNT PAID", colServices + colServicesW - 5, yPosition + 7, {
      align: "right",
    });
    pdf.text(
      `${currencyDisplay} ${paidAmount.toFixed(2)}`,
      colTotal + 3,
      yPosition + 7
    );

    pdf.setTextColor(...darkText);
    yPosition += paidRowHeight;
  }

  // ===== REMAINING AMOUNT ROW =====
  if (status !== "paid" && remainingAmount > 0) {
    const remainingRowHeight = 10;
    drawBox(margin, yPosition, pageWidth - 2 * margin, remainingRowHeight);

    pdf.line(
      colServices,
      yPosition,
      colServices,
      yPosition + remainingRowHeight
    );
    pdf.line(colSac, yPosition, colSac, yPosition + remainingRowHeight);
    pdf.line(colQty, yPosition, colQty, yPosition + remainingRowHeight);
    pdf.line(colPrice, yPosition, colPrice, yPosition + remainingRowHeight);
    pdf.line(
      colDiscount,
      yPosition,
      colDiscount,
      yPosition + remainingRowHeight
    );
    pdf.line(
      colPaymentDate,
      yPosition,
      colPaymentDate,
      yPosition + remainingRowHeight
    );
    pdf.line(
      colPaymentMethod,
      yPosition,
      colPaymentMethod,
      yPosition + remainingRowHeight
    );
    pdf.line(colTotal, yPosition, colTotal, yPosition + remainingRowHeight);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(200, 0, 0); // Red color for remaining amount
    // MOVE to Services column
    pdf.text(
      "REMAINING AMOUNT",
      colServices + colServicesW - 5,
      yPosition + 7,
      {
        align: "right",
      }
    );
    pdf.text(
      `${currencyDisplay} ${remainingAmount.toFixed(2)}`,
      colTotal + 3,
      yPosition + 7
    );

    pdf.setTextColor(...darkText);
    yPosition += remainingRowHeight;
  }

  }

  // ===== 5. AMOUNT IN WORDS =====
  if (yPosition > pageHeight - 40) {
    pdf.addPage();
    yPosition = margin;
  }

  const wordsHeight = 15;
  drawBox(margin, yPosition, pageWidth - 2 * margin, wordsHeight);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("Total Amount (in words)", margin + 3, yPosition + 6);

  pdf.setFont("helvetica", "normal");
  const amountInWords = getAmountInWords(totalAmt, currency);

  // Split long amount text to fit in the box
  const amountLines = pdf.splitTextToSize(
    amountInWords + " Only",
    pageWidth - 2 * margin - 10
  );
  pdf.text(amountLines, margin + 3, yPosition + 11);

  yPosition += wordsHeight + 2;

  // ===== 6. QR CODE AND STAMP SECTION =====
  const qrStampSectionHeight = 35;

  // Check if we need a new page for QR/Stamp section
  if (yPosition + qrStampSectionHeight > pageHeight - margin) {
    pdf.addPage();
    yPosition = margin;
  }

  // Create a container for QR code and stamp
  drawBox(margin, yPosition, pageWidth - 2 * margin, qrStampSectionHeight);

  // ===== LEFT SIDE: QR CODE =====
  const qrCodeUrl = getImageUrl(companySettings.qrCode);
  if (qrCodeUrl && invoiceData.includeQrCode) {
    try {
      const qrCodeSize = 25;
      const qrCodeX = margin + 5;
      const qrCodeY = yPosition + 5;

      // Add QR code image
      pdf.addImage(
        qrCodeUrl,
        "PNG",
        qrCodeX,
        qrCodeY,
        qrCodeSize,
        qrCodeSize,
        undefined,
        "FAST"
      );

      // Add a small border around the QR code
      pdf.setDrawColor(150, 150, 150);
      pdf.setLineWidth(0.2);
      pdf.rect(qrCodeX, qrCodeY, qrCodeSize, qrCodeSize);

      // Add "Scan to Pay" text below QR code
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7);
      pdf.setTextColor(0, 100, 0);
      pdf.text(
        "Scan to Pay",
        qrCodeX + qrCodeSize / 2,
        qrCodeY + qrCodeSize + 4,
        {
          align: "center",
        }
      );
    } catch (error) {
      console.error("Error adding QR code to PDF:", error);
    }
  }

  // ===== RIGHT SIDE: STAMP =====
  if (invoiceData.includeStamp) {
    const stampUrl = getImageUrl(companySettings.stamp);
    if (stampUrl) {
      try {
        const stampSize = 25;
        const stampX = pageWidth - margin - stampSize - 5;
        const stampY = yPosition + 5;

        // Add stamp image
        pdf.addImage(
          stampUrl,
          "PNG",
          stampX,
          stampY,
          stampSize,
          stampSize,
          undefined,
          "FAST"
        );

        // Add a small border around the stamp
        pdf.setDrawColor(150, 150, 150);
        pdf.setLineWidth(0.2);
        pdf.rect(stampX, stampY, stampSize, stampSize);

        // Add "Authorized Signatory" text below stamp
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        pdf.setTextColor(...darkText);
        pdf.text(
          "Authorized Stamp",
          stampX + stampSize / 2,
          stampY + stampSize + 4,
          {
            align: "center",
          }
        );
      } catch (error) {
        console.error("Error adding stamp to PDF:", error);
      }
    }
  }

  // ===== CENTER: COMPUTER-GENERATED TEXT =====
  const computerGeneratedText = [
    "This is a computer-generated invoice. Signature is not required.",
    "The invoice is automatically approved and does not need manual authorization",
  ];

  pdf.setFont("helvetica", "italic", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);

  const textX = margin + 40;
  const textY = yPosition + 10;

  computerGeneratedText.forEach((line, index) => {
    pdf.text(line, textX, textY + index * 4);
  });

  yPosition += qrStampSectionHeight + 2;

  // ===== NEW: BANK DETAILS SECTION =====
  const bankDetails = companySettings.bankDetails || {};
  const hasBankDetails =
    bankDetails &&
    (bankDetails.accountName ||
      bankDetails.bankName ||
      bankDetails.accountNumber ||
      bankDetails.ifscCode ||
      bankDetails.branch);

  if (invoiceData.includeBankDetails && hasBankDetails) {
    // Check if we need a new page for bank details
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      yPosition = margin;
    }

    const bankDetailsHeight = 35;
    drawBox(margin, yPosition, pageWidth - 2 * margin, bankDetailsHeight);

    // Bank Details Header
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 139); // Dark blue color for bank details header
    pdf.text("BANK DETAILS", margin + 5, yPosition + 8);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...darkText); // Reset to dark text

    let bankY = yPosition + 15;

    // Account Name and Bank Name (First Line)
    if (bankDetails.accountName) {
      pdf.text(`Account Name: ${bankDetails.accountName}`, margin + 5, bankY);
    }
    if (bankDetails.bankName) {
      pdf.text(`Bank Name: ${bankDetails.bankName}`, pageWidth / 2 + 5, bankY);
    }

    bankY += 6;

    // Account Number and IFSC Code (Second Line)
    if (bankDetails.accountNumber) {
      pdf.text(`Account No.: ${bankDetails.accountNumber}`, margin + 5, bankY);
    }
    if (bankDetails.ifscCode) {
      pdf.text(`IFSC Code: ${bankDetails.ifscCode}`, pageWidth / 2 + 5, bankY);
    }

    bankY += 6;

    // Branch (Third Line)
    if (bankDetails.branch) {
      pdf.text(`Branch: ${bankDetails.branch}`, margin + 5, bankY);
    }

    yPosition += bankDetailsHeight + 2;
  }

  // ===== 7. TERMS AND CONDITIONS =====
  const termsText = companySettings.termsAndConditions || "";

  if (termsText.trim()) {
    // Check if we need a new page
    if (yPosition > pageHeight - 40) {
      pdf.addPage();
      yPosition = margin;
    }

    const termsHeight = 25;
    drawBox(margin, yPosition, pageWidth - 2 * margin, termsHeight);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text("Terms and Conditions", margin + 3, yPosition + 6);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...darkText);

    const termLines = pdf.splitTextToSize(
      termsText,
      pageWidth - 2 * margin - 10
    );

    // Calculate how many lines can fit in the reduced height
    const maxLines = Math.floor((termsHeight - 8) / 3.5);
    const displayLines = termLines.slice(0, maxLines);

    pdf.text(displayLines, margin + 3, yPosition + 12);

    // If there are more lines, add continuation indicator
    if (termLines.length > maxLines) {
      pdf.text("...", margin + 3, yPosition + termsHeight - 3);
    }
  }

  // Save PDF
  const formatCustomerName = (name) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 30);
  };

  const customerName = getString(invoiceData.customerName) || "customer";
  const formattedCustomerName = formatCustomerName(customerName);
  const fileName = `${getString(
    invoiceData.invoiceNumber
  )}-${formattedCustomerName}.pdf`;
  console.log("Generating PDF:", fileName);
  pdf.save(fileName);
};
