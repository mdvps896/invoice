import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Business from "@/models/Business";
import Settings from "@/models/Settings";
import { getActiveBusinessId, getMainBusinessId, BUSINESS_COOKIE, businessCookieOptions } from "@/lib/business";

// GET - list all businesses and which one is active
export async function GET() {
  try {
    await connectToDatabase();
    const activeId = await getActiveBusinessId();
    const businesses = await Business.findAll({ order: [["id", "ASC"]] });
    const mainId = await getMainBusinessId();
    return NextResponse.json({ businesses, activeId: String(activeId), mainId: String(mainId) });
  } catch (error) {
    console.error("Error fetching businesses:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// POST - create a new (empty) business and switch to it
export async function POST(request) {
  try {
    await connectToDatabase();
    const { name } = await request.json();

    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return NextResponse.json({ message: "Business name is required" }, { status: 400 });
    }

    const business = await Business.create({ name });
    // Each business gets its own settings (company name, logo, bank details, ...)
    await Settings.create({ businessId: business.id, companyName: business.name });

    const response = NextResponse.json(
      { message: "Business created", business, activeId: String(business.id) },
      { status: 201 }
    );
    response.cookies.set(BUSINESS_COOKIE, String(business.id), businessCookieOptions);
    return response;
  } catch (error) {
    console.error("Error creating business:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
