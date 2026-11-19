import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import Invoice from "@/models/Invoice";

// GET - Fetch all invoices with currency
export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const invoices = await Invoice.findAll({
      where: { businessId },
      attributes: ["id", "invoiceNumber", "customerName", "date", "total", "currency", "status", "profit", "loss"],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
    });

    return NextResponse.json(invoices);
    
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { message: "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const body = await request.json();
    const { invoiceId, profit, loss } = body;

    console.log("Received update request:", { invoiceId, profit, loss });

    if (!invoiceId) {
      return NextResponse.json(
        { message: "Invoice ID is required" },
        { status: 400 }
      );
    }

    // Validate at least one field is provided
    if (profit === undefined && loss === undefined) {
      return NextResponse.json(
        { message: "Either profit or loss amount is required" },
        { status: 400 }
      );
    }

    // Prepare update object
    const updateData = {
      updatedAt: new Date()
    };

    // FIXED: Check which value is non-zero to determine what to update
    // This prevents the second condition from overwriting the first
    if (profit !== undefined && profit > 0) {
      const profitNumber = Number(profit);
      if (isNaN(profitNumber) || profitNumber < 0) {
        return NextResponse.json(
          { message: "Profit must be a positive number" },
          { status: 400 }
        );
      }
      updateData.profit = profitNumber;
      updateData.loss = 0; // Clear loss when setting profit
    } else if (loss !== undefined && loss > 0) {
      const lossNumber = Number(loss);
      if (isNaN(lossNumber) || lossNumber < 0) {
        return NextResponse.json(
          { message: "Loss must be a positive number" },
          { status: 400 }
        );
      }
      updateData.loss = lossNumber;
      updateData.profit = 0; // Clear profit when setting loss
    } else {
      // If both are 0 or undefined, clear both
      updateData.profit = 0;
      updateData.loss = 0;
    }

    console.log("Update data:", updateData);

    // Update the invoice
    const updatedInvoice = await Invoice.findOne({ where: { id: invoiceId, businessId } });

    if (!updatedInvoice) {
      return NextResponse.json(
        { message: "Invoice not found" },
        { status: 404 }
      );
    }

    await updatedInvoice.update(updateData);

    console.log("Invoice updated successfully:", updatedInvoice);

    return NextResponse.json({
      success: true,
      message: updateData.profit > 0 ? "Profit updated successfully" : "Loss updated successfully",
      invoice: updatedInvoice
    });

  } catch (error) {
    console.error("Error updating profit/loss:", error);
    return NextResponse.json(
      { message: "Internal server error: " + error.message },
      { status: 500 }
    );
  }
}