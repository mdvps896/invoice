// app/api/invoices/[id]/payments/route.js
// Record (POST) or remove (DELETE ?paymentId=) a payment against one service of an invoice.
import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase, { sequelize } from "@/lib/db";
import Invoice, {
  InvoiceItem,
  InvoicePayment,
  buildLedger,
  invoiceIncludes,
  recalcInvoice,
} from "@/models/Invoice";
import { PAYMENT_METHODS, validationMessages } from "@/lib/modelHelpers";

const fullInvoice = (id, businessId) =>
  Invoice.findOne({
    where: { id, businessId },
    include: invoiceIncludes(),
    order: [[{ model: InvoiceItem, as: "items" }, "id", "ASC"]],
  });

const bad = (message, status = 400) => NextResponse.json({ message }, { status });

export async function POST(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    const { id } = await params;
    const body = await request.json();

    const invoice = await Invoice.findOne({ where: { id, businessId } });
    if (!invoice) return bad("Invoice not found", 404);

    const amount = Math.round((parseFloat(body.amount) || 0) * 100) / 100;
    if (!(amount > 0)) return bad("Enter an amount greater than 0");

    const method = body.paymentMethod || "cash";
    if (!PAYMENT_METHODS.includes(method)) return bad("Invalid payment method");

    const date = body.paymentDate ? new Date(body.paymentDate) : new Date();
    if (Number.isNaN(date.getTime())) return bad("Invalid payment date");

    const item = await InvoiceItem.findOne({ where: { id: body.itemId, invoiceId: invoice.id } });
    if (!item) return bad("Service not found on this invoice");

    // never accept more than what is still pending on this service
    const payments = await InvoicePayment.findAll({ where: { invoiceId: invoice.id } });
    const ledger = buildLedger(
      [item.get({ plain: true })],
      payments.map((p) => p.get({ plain: true }))
    );
    const balance = ledger[item.id].balance;
    if (balance <= 0) return bad("This service is already fully paid");
    if (amount > balance + 0.001) {
      return bad(`Amount is more than the pending balance (${balance.toFixed(2)})`);
    }

    await sequelize.transaction(async (transaction) => {
      await InvoicePayment.create(
        {
          invoiceId: invoice.id,
          itemId: item.id,
          amount,
          paymentDate: date,
          paymentMethod: method,
          note: (body.note || "").toString().slice(0, 255),
        },
        { transaction }
      );
      await recalcInvoice(invoice.id, transaction);
    });

    return NextResponse.json(
      { message: "Payment added", invoice: await fullInvoice(id, businessId) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding payment:", error);
    if (error.name === "SequelizeValidationError") {
      return NextResponse.json(
        { message: "Validation failed", errors: validationMessages(error) },
        { status: 400 }
      );
    }
    return bad("Internal server error", 500);
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    const { id } = await params;
    const paymentId = new URL(request.url).searchParams.get("paymentId");

    const invoice = await Invoice.findOne({ where: { id, businessId } });
    if (!invoice) return bad("Invoice not found", 404);

    const payment = await InvoicePayment.findOne({
      where: { id: paymentId, invoiceId: invoice.id },
    });
    if (!payment) return bad("Payment not found", 404);

    await sequelize.transaction(async (transaction) => {
      await payment.destroy({ transaction });
      await recalcInvoice(invoice.id, transaction);
    });

    return NextResponse.json({
      message: "Payment removed",
      invoice: await fullInvoice(id, businessId),
    });
  } catch (error) {
    console.error("Error removing payment:", error);
    return bad("Internal server error", 500);
  }
}
