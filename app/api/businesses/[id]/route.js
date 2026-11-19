import { NextResponse } from "next/server";
import connectToDatabase, { sequelize } from "@/lib/db";
import Business from "@/models/Business";
import Settings from "@/models/Settings";
import Customer from "@/models/Customer";
import Product from "@/models/Product";
import CustomSpending from "@/models/CustomSpending";
import Invoice, { InvoiceItem } from "@/models/Invoice";
import { BUSINESS_COOKIE, businessCookieOptions, getMainBusinessId } from "@/lib/business";
import { deleteImage } from "@/lib/imageStorage";

// DELETE - permanently remove a business and everything inside it.
// The main business (the first one, "MD Consultancy") can never be deleted.
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const businessId = parseInt(id, 10);
    if (!businessId) {
      return NextResponse.json({ message: "Invalid business id" }, { status: 400 });
    }

    const mainId = await getMainBusinessId();
    if (businessId === mainId) {
      return NextResponse.json(
        { message: "The main business cannot be deleted" },
        { status: 403 }
      );
    }

    const business = await Business.findByPk(businessId);
    if (!business) {
      return NextResponse.json({ message: "Business not found" }, { status: 404 });
    }

    // Images that belong to this business (logo, stamp, QR code)
    const settings = await Settings.findOne({ where: { businessId } });

    await sequelize.transaction(async (transaction) => {
      const invoiceIds = (
        await Invoice.findAll({ where: { businessId }, attributes: ["id"], transaction })
      ).map((i) => i.id);
      if (invoiceIds.length) {
        await InvoiceItem.destroy({ where: { invoiceId: invoiceIds }, transaction });
      }
      await Invoice.destroy({ where: { businessId }, transaction });
      await Customer.destroy({ where: { businessId }, transaction });
      await Product.destroy({ where: { businessId }, transaction });
      await CustomSpending.destroy({ where: { businessId }, transaction });
      await Settings.destroy({ where: { businessId }, transaction });
      await Business.destroy({ where: { id: businessId }, transaction });
    });

    // Remove the image files only after the database delete succeeded
    if (settings) {
      for (const name of [settings.logoPublicId, settings.stampPublicId, settings.qrCodePublicId]) {
        try {
          await deleteImage(name);
        } catch {}
      }
    }

    // Go back to the main business (also fixes the browser cookie)
    const response = NextResponse.json({ message: "Business deleted", activeId: String(mainId) });
    response.cookies.set(BUSINESS_COOKIE, String(mainId), businessCookieOptions);
    return response;
  } catch (error) {
    console.error("Error deleting business:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
