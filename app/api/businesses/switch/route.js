import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Business from "@/models/Business";
import { BUSINESS_COOKIE, businessCookieOptions } from "@/lib/business";

// POST - switch the active business
export async function POST(request) {
  try {
    await connectToDatabase();
    const { id } = await request.json();

    const business = await Business.findByPk(id);
    if (!business) {
      return NextResponse.json({ message: "Business not found" }, { status: 404 });
    }

    const response = NextResponse.json({ message: "Switched", business });
    response.cookies.set(BUSINESS_COOKIE, String(business.id), businessCookieOptions);
    return response;
  } catch (error) {
    console.error("Error switching business:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
