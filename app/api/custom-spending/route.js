// app/api/custom-spending/route.js

import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import CustomSpending from "@/models/CustomSpending";

// GET - Fetch all custom spending entries
export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const spendingEntries = await CustomSpending.findAll({
      where: { businessId },
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
    });

    return NextResponse.json(spendingEntries);
    
  } catch (error) {
    console.error("Error fetching custom spending:", error);
    return NextResponse.json(
      { message: "Failed to fetch custom spending entries" },
      { status: 500 }
    );
  }
}

// POST - Create a new custom spending entry
export async function POST(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const body = await request.json();
    
    // Required fields validation - REMOVED CATEGORY
    if (!body.description || !body.amount) {
      return NextResponse.json(
        { message: "Description and amount are required" },
        { status: 400 }
      );
    }

    const amount = Number(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { message: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    const spendingEntry = await CustomSpending.create({
      businessId,
      description: body.description,
      amount: amount,
      currency: body.currency || "INR",
      date: body.date ? new Date(body.date) : new Date(),
      paymentMethod: body.paymentMethod || "cash",
      notes: body.notes || "",
      vendor: body.vendor || "",
      isRecurring: body.isRecurring || false,
      recurrencePeriod: body.recurrencePeriod || "",
    });

    return NextResponse.json({
      success: true,
      message: "Custom spending entry added",
      data: spendingEntry
    });

  } catch (error) {
    console.error("Error creating custom spending:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update a custom spending entry
export async function PUT(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { message: "Spending entry ID is required" },
        { status: 400 }
      );
    }

    if (updateData.amount) {
      const amount = Number(updateData.amount);
      if (isNaN(amount) || amount <= 0) {
        return NextResponse.json(
          { message: "Amount must be a positive number" },
          { status: 400 }
        );
      }
    }

    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const updatedEntry = await CustomSpending.findOne({ where: { id, businessId } });

    if (!updatedEntry) {
      return NextResponse.json(
        { message: "Spending entry not found" },
        { status: 404 }
      );
    }

    await updatedEntry.update(CustomSpending.fromApi(updateData));

    return NextResponse.json({
      success: true,
      message: "Spending entry updated",
      data: updatedEntry
    });

  } catch (error) {
    console.error("Error updating custom spending:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a custom spending entry
export async function DELETE(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { message: "Spending entry ID is required" },
        { status: 400 }
      );
    }

    const deletedEntry = await CustomSpending.findOne({ where: { id, businessId } });

    if (!deletedEntry) {
      return NextResponse.json(
        { message: "Spending entry not found" },
        { status: 404 }
      );
    }

    await deletedEntry.destroy();

    return NextResponse.json({
      success: true,
      message: "Spending entry deleted"
    });

  } catch (error) {
    console.error("Error deleting custom spending:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}