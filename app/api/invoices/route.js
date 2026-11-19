// app/api/invoices/route.js
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import { Op } from "sequelize";
import { sequelize } from "@/lib/db";
import Invoice, { InvoiceItem, buildItem, invoiceIncludes } from "@/models/Invoice";
import Customer from "@/models/Customer";
import { validationMessages } from "@/lib/modelHelpers";

export async function GET(request) {
  let retryCount = 0;
  const maxRetries = 3;

  while (retryCount < maxRetries) {
    try {
      console.log(
        `Attempting database connection (attempt ${retryCount + 1})...`
      );
      await connectToDatabase();
    const businessId = await getActiveBusinessId();
      console.log("Database connected successfully for invoices fetch");

      const { searchParams } = new URL(request.url);
      const status = searchParams.get("status");
      const search = searchParams.get("search");
      const currency = searchParams.get("currency");

      let query = { businessId };

      // Filter by status
      if (status && status !== "all") {
        query.status = status;
      }

      // Filter by currency
      if (currency && currency !== "all") {
        query.currency = currency;
      }

      // Search by customer name or invoice number
      if (search) {
        const like = "%" + search.replace(/[\\%_]/g, "\\$&") + "%";
        query[Op.or] = [
          { invoiceNumber: { [Op.like]: like } },
          { customerName: { [Op.like]: like } },
        ];
      }

      console.log("Fetching invoices with query:", query);

      const invoices = await Invoice.findAll({
        where: query,
        include: invoiceIncludes(),
        order: [
          ["createdAt", "DESC"],
          ["id", "DESC"],
          [{ model: InvoiceItem, as: "items" }, "id", "ASC"],
        ],
      });

      console.log(`Successfully fetched ${invoices.length} invoices`);

      return NextResponse.json(invoices);
    } catch (error) {
      retryCount++;
      console.error(`Error fetching invoices (attempt ${retryCount}):`, error);

      if (retryCount >= maxRetries) {
        console.error("All retry attempts failed");
        return NextResponse.json(
          {
            message: "Failed to fetch invoices after multiple attempts",
            error:
              process.env.NODE_ENV === "development"
                ? error.message
                : "Database connection error",
          },
          { status: 500 }
        );
      }

      // Wait before retrying (exponential backoff)
      await new Promise((resolve) => setTimeout(resolve, 1000 * retryCount));
    }
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const body = await request.json();
    const {
      customer,
      customerName,
      customerEmail, 
      customerCountry,
      customerPhoneCode,
      customerPhone,
      customerAddress,
      date,
      currency,
      billingType,
      taxRate,
      items,
      dueDate,
      notes,
      subtotal,
      taxAmount,
      total,
      discount,
      status,
      paymentMethod,
      includeQrCode,
      includeStamp,
      includeBanner,
      includeBankDetails,
    } = body;

    // Validate required fields
    if (!customer && !customerName) {
      return NextResponse.json(
        { message: "Customer or customer name is required" },
        { status: 400 }
      );
    }

    if (!items || items.length === 0) {
      return NextResponse.json(
        { message: "At least one item is required" },
        { status: 400 }
      );
    }

    // Calculate totals manually as fallback
    const calculatedSubtotal = items.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
    const calculatedTaxAmount =
      billingType === "gst" ? (calculatedSubtotal * (taxRate || 0)) / 100 : 0;
    const calculatedTotal = calculatedSubtotal + calculatedTaxAmount;

    // Calculate paid amount from items
    const calculatedPaidAmount = items.reduce((sum, item) => {
      if (item.paymentDate && item.paymentMethod) {
        return sum + (item.amount || 0);
      }
      return sum;
    }, 0);

    const calculatedRemainingAmount = calculatedTotal - calculatedPaidAmount;

    // Determine status based on payments
    let calculatedStatus = status || "pending";
    if (calculatedPaidAmount > 0) {
      if (calculatedRemainingAmount === 0) {
        calculatedStatus = "paid";
      } else {
        calculatedStatus = "partially_paid";
      }
    }

    // ===== Generate simple invoice number MDBVN1001 =====
    const lastInvoice = await Invoice.findOne({
      where: { businessId },
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
    });

    let nextSequence = 1001;

    if (lastInvoice && lastInvoice.invoiceNumber) {
      const match = lastInvoice.invoiceNumber.match(/MDBVN(\d+)/);
      if (match && match[1]) {
        nextSequence = parseInt(match[1]) + 1;
      } else {
        const fallbackMatch = lastInvoice.invoiceNumber.match(/MBVN(\d+)/);
        if (fallbackMatch && fallbackMatch[1]) {
          nextSequence = parseInt(fallbackMatch[1]) + 1;
        }
      }
    }

    const invoiceNumber = `MDBVN${nextSequence}`;
    // ===== END UPDATED PART =====

    // A linked customer must belong to the active business
    let validCustomerId = null;
    if (customer) {
      const owned = await Customer.findOne({ where: { id: customer, businessId }, attributes: ["id"] });
      if (!owned) {
        return NextResponse.json({ message: "Customer not found" }, { status: 400 });
      }
      validCustomerId = owned.id;
    }

    // Due date is mandatory while the invoice is pending
    if (calculatedStatus === "pending" && !dueDate) {
      return NextResponse.json(
        { message: "Validation failed", errors: ["Path `dueDate` is required."] },
        { status: 400 }
      );
    }

    // Items: amount = qty * rate - discount, isPaid derived from payment date + method
    const itemRows = items.map(buildItem);
    const itemsPaidAmount = itemRows.reduce(
      (sum, i) => (i.isPaid ? sum + (i.amount || 0) : sum),
      0
    );
    let finalPaidAmount = itemsPaidAmount;
    let finalRemainingAmount = calculatedTotal - itemsPaidAmount;
    let finalStatus = calculatedStatus;
    if (finalPaidAmount > 0) {
      if (finalRemainingAmount === 0) finalStatus = "paid";
      else if (finalPaidAmount < calculatedTotal) finalStatus = "partially_paid";
    }
    // Invoice marked "paid" by the user: the whole total (including GST) is paid,
    // same rule as the edit (PUT) route. Without this a GST invoice saved as Paid
    // ended up "Partially Paid" because the tax is not part of the item amounts.
    if (status === "paid") {
      finalPaidAmount = calculatedTotal;
      finalRemainingAmount = 0;
      finalStatus = "paid";
    }

    // Create the invoice with SAC number field
    const invoiceData = {
      businessId,
      invoiceNumber,
      customerId: validCustomerId,
      customerName: customerName || "Walk-in Customer",
      customerEmail: customerEmail || "",
      customerCountry: customerCountry || "India",
      customerPhoneCode: customerPhoneCode || "+91",
      customerPhone: customerPhone || "",
      customerAddress: customerAddress || "",
      date: date || new Date(),
      dueDate: dueDate || null,
      currency: currency || "INR",
      billingType: billingType || "non-gst",
      taxRate: billingType === "gst" ? taxRate || 18 : 0,
      subtotal: calculatedSubtotal,
      taxAmount: calculatedTaxAmount,
      total: calculatedTotal,
      paidAmount: finalPaidAmount,
      remainingAmount: finalRemainingAmount,
      notes: notes || "",
      status: finalStatus,
      paymentMethod: paymentMethod || "cash",
      includeQrCode: includeQrCode !== undefined ? includeQrCode : true,
      includeStamp: includeStamp !== undefined ? includeStamp : true,
      includeBanner: includeBanner !== undefined ? includeBanner : true,
      includeBankDetails:
        includeBankDetails !== undefined ? includeBankDetails : true,
    };

    console.log("Received invoice data with SAC numbers:", {
      customerName: body.customerName,
      items: items.map((item) => ({
        description: item.description,
        sacNumber: item.sacNumber || "", // Added for logging
        quantity: item.quantity,
        rate: item.rate,
      })),
      paidAmount: calculatedPaidAmount,
      remainingAmount: calculatedRemainingAmount,
      status: calculatedStatus,
    });

    // Save invoice + items atomically
    const created = await sequelize.transaction(async (transaction) => {
      const inv = await Invoice.create(invoiceData, { transaction });
      await InvoiceItem.bulkCreate(
        itemRows.map((row) => ({ ...row, invoiceId: inv.id })),
        { transaction, validate: true }
      );
      return inv;
    });

    // Refresh the invoice to get calculated fields
    const savedInvoice = await Invoice.findOne({
      where: { id: created.id, businessId },
      include: invoiceIncludes(),
      order: [[{ model: InvoiceItem, as: "items" }, "id", "ASC"]],
    });

    return NextResponse.json(
      {
        message: "Invoice created successfully",
        invoice: savedInvoice,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating invoice:", error);

    if (error.name === "SequelizeUniqueConstraintError") {
      return NextResponse.json(
        { message: "Invoice number already exists" },
        { status: 400 }
      );
    }

    if (error.name === "SequelizeValidationError") {
      const errors = validationMessages(error);
      return NextResponse.json(
        { message: "Validation failed", errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}