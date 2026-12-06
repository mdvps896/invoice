// app/api/invoices/[id]/route.js
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import { sequelize } from "@/lib/db";
import Invoice, { InvoiceItem, buildItem, invoiceIncludes, recalcInvoice } from "@/models/Invoice";
import Customer from "@/models/Customer";
import { validationMessages } from "@/lib/modelHelpers";

const findFullInvoice = (id, businessId) =>
  Invoice.findOne({
    where: { id, businessId },
    include: invoiceIncludes(),
    order: [[{ model: InvoiceItem, as: "items" }, "id", "ASC"]],
  });

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const { id } = await params;

    const invoice = await findFullInvoice(id, businessId);

    if (!invoice) {
      return NextResponse.json(
        { message: "Invoice not found" },
        { status: 404 }
      );
    }

    // Ensure items have sacNumber field
    const invoiceWithSAC = invoice.toJSON();
    if (invoiceWithSAC.items) {
      invoiceWithSAC.items = invoiceWithSAC.items.map((item) => ({
        ...item,
        sacNumber: item.sacNumber || "", // Ensure sacNumber exists
      }));
    }

    console.log("Returning invoice with SAC:", {
      invoiceId: id,
      itemsCount: invoiceWithSAC.items?.length,
      hasSAC: invoiceWithSAC.items?.map((i) => ({
        desc: i.description,
        sac: i.sacNumber,
      })),
    });

    return NextResponse.json(invoiceWithSAC);
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const { id } = await params;
    const body = await request.json();

    // Extract all fields including the new ones - ADD includeBankDetails
    const {
      customer,
      customerName,
      customerEmail,
      customerCountry,
      customerPhoneCode,
      customerPhone,
      customerAddress,
      date,
      dueDate,
      currency,
      status,
      paymentMethod,
      billingType,
      taxRate,
      items,
      subtotal,
      taxAmount,
      total,
      notes,
      includeQrCode,
      includeStamp,
      includeBanner,
      includeBankDetails,
    } = body;

    // Validate required fields
    if (!customerName) {
      return NextResponse.json(
        { message: "Customer name is required" },
        { status: 400 }
      );
    }

    if (!items || items.length === 0) {
      return NextResponse.json(
        { message: "At least one item is required" },
        { status: 400 }
      );
    }

    // Calculate paid amount from items
    const calculatedPaidAmount = items.reduce((sum, item) => {
      if (item.paymentDate && item.paymentMethod) {
        return sum + (item.amount || 0);
      }
      return sum;
    }, 0);

    // Calculate totals
    const calculatedSubtotal = items.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
    const calculatedTaxAmount =
      billingType === "gst" ? (calculatedSubtotal * (taxRate || 0)) / 100 : 0;
    const calculatedTotal = calculatedSubtotal + calculatedTaxAmount;

    // When status is "paid", include GST in paid amount
    let finalPaidAmount = calculatedPaidAmount;
    let finalRemainingAmount = calculatedTotal - finalPaidAmount;

    // Determine status - FIXED: Use let instead of const
    let calculatedStatus = status || "pending";

    if (status === "paid") {
      finalPaidAmount = calculatedTotal; // Include GST
      finalRemainingAmount = 0;
      calculatedStatus = "paid";
    } else if (finalPaidAmount > 0) {
      if (finalRemainingAmount === 0) {
        calculatedStatus = "paid";
      } else {
        calculatedStatus = "partially_paid";
      }
    }

    // A linked customer must belong to the active business
    let validCustomerId = null;
    if (customer) {
      const owned = await Customer.findOne({ where: { id: customer, businessId }, attributes: ["id"] });
      if (!owned) {
        return NextResponse.json({ message: "Customer not found" }, { status: 400 });
      }
      validCustomerId = owned.id;
    }

    // Create update object with all fields - ADD sacNumber to items
    const updateData = {
      customerId: validCustomerId,
      customerName,
      customerEmail: customerEmail || "",

      customerCountry: customerCountry || "India",
      customerPhoneCode: customerPhoneCode || "+91",
      customerPhone: customerPhone || "",
      customerAddress: customerAddress || "",
      date: date || new Date(),
      dueDate: dueDate || null,
      currency: currency || "INR",
      status: calculatedStatus,
      paymentMethod: paymentMethod || "cash",
      billingType: billingType || "non-gst",
      taxRate: billingType === "gst" ? taxRate || 18 : 0,
      subtotal: parseFloat(calculatedSubtotal),
      taxAmount: parseFloat(calculatedTaxAmount),
      total: parseFloat(calculatedTotal),
      paidAmount: parseFloat(finalPaidAmount),
      remainingAmount: parseFloat(finalRemainingAmount),
      notes: notes || "",
      includeQrCode: includeQrCode !== undefined ? includeQrCode : true,
      includeStamp: includeStamp !== undefined ? includeStamp : true,
      includeBanner: includeBanner !== undefined ? includeBanner : true,
      includeBankDetails:
        includeBankDetails !== undefined ? includeBankDetails : true,
    };

    // Log the update data for debugging
    // Items keep the amount supplied by the client (same as before)
    const itemRows = items.map((item) => ({
      ...buildItem(item),
      amount: parseFloat(item.amount),
    }));

    const existing = await Invoice.findOne({ where: { id, businessId } });
    if (!existing) {
      return NextResponse.json(
        { message: "Invoice not found" },
        { status: 404 }
      );
    }

    // Update the invoice and sync its items atomically. Items that already exist
    // are updated in place (matched by id) so the payments recorded against
    // them are kept; removed items take their payments with them.
    await sequelize.transaction(async (transaction) => {
      await existing.update(updateData, { transaction });

      const current = await InvoiceItem.findAll({
        where: { invoiceId: existing.id },
        order: [["id", "ASC"]],
        transaction,
      });
      const currentIds = new Set(current.map((i) => i.id));
      const clientSendsIds = items.some((i) => i.id || i._id);
      const keep = new Set();
      const plan = itemRows.map((row, idx) => {
        // clients that send no ids (older app builds): match by position
        let rid = clientSendsIds ? Number(items[idx].id || items[idx]._id) : current[idx]?.id;
        if (!currentIds.has(rid) || keep.has(rid)) rid = null;
        if (rid) keep.add(rid);
        return { row, rid };
      });

      const removed = current.filter((i) => !keep.has(i.id)).map((i) => i.id);
      if (removed.length) {
        await InvoiceItem.destroy({ where: { id: removed }, individualHooks: true, transaction });
      }
      for (const { row, rid } of plan) {
        if (rid) {
          await InvoiceItem.update(row, { where: { id: rid }, transaction });
        } else {
          await InvoiceItem.create({ ...row, invoiceId: existing.id }, { transaction });
        }
      }

      // payments recorded with the Pay button count too
      if (status !== "paid") await recalcInvoice(existing.id, transaction);
    });

    const invoice = await findFullInvoice(id, businessId);

    return NextResponse.json(
      {
        message: "Invoice updated successfully",
        invoice,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating invoice:", error);

    // Handle validation errors
    if (error.name === "SequelizeValidationError") {
      const errors = validationMessages(error);
      return NextResponse.json(
        { message: "Validation failed", errors },
        { status: 400 }
      );
    }

    // Handle duplicate key errors
    if (error.name === "SequelizeUniqueConstraintError") {
      return NextResponse.json(
        { message: "Invoice number already exists" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const { id } = await params;

    const invoice = await Invoice.findOne({ where: { id, businessId } });

    if (!invoice) {
      return NextResponse.json(
        { message: "Invoice not found" },
        { status: 404 }
      );
    }

    // Items are removed by ON DELETE CASCADE
    await invoice.destroy();

    return NextResponse.json(
      { message: "Invoice deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
