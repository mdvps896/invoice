import { NextResponse } from "next/server";
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from "@/lib/db";
import Settings from "@/models/Settings";
import Business from "@/models/Business";
import { saveImage, deleteImage } from "@/lib/imageStorage";

// GET - Fetch settings
export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const settings = await Settings.getSettings(businessId);

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { message: "Error fetching settings", error: error.message },
      { status: 500 }
    );
  }
}

// POST - Update settings
export async function POST(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();

    const settingsData = await request.json();
    console.log("Received settings data for update:", {
      hasLogo: !!settingsData.logo,
      hasStamp: !!settingsData.stamp,
      hasQrCode: !!settingsData.qrCode, // Add QR code logging
      logoType: typeof settingsData.logo,
      stampType: typeof settingsData.stamp,
      qrCodeType: typeof settingsData.qrCode, // Add QR code logging
    });

    // Get existing settings
    const existingSettings = await Settings.getSettings(businessId);

    // Handle logo upload if new logo provided (base64 string)
    if (
      settingsData.logo &&
      typeof settingsData.logo === "string" &&
      settingsData.logo.startsWith("data:image")
    ) {
      console.log("Uploading new logo to local storage...");

      // Delete old logo if exists
      if (existingSettings.logoPublicId) {
        try {
          await deleteImage(existingSettings.logoPublicId);
        } catch (error) {
          console.log("Error deleting old logo:", error.message);
        }
      }

      // Upload new logo
      const logoResult = await saveImage(settingsData.logo);
      settingsData.logo = {
        url: logoResult.url,
        public_id: logoResult.public_id,
      };
      console.log("Logo uploaded successfully");
    } else if (settingsData.logo === null) {
      // Delete logo if explicitly set to null (user clicked remove)
      if (existingSettings.logoPublicId) {
        try {
          await deleteImage(existingSettings.logoPublicId);
        } catch (error) {
          console.log("Error deleting logo:", error.message);
        }
      }
      settingsData.logo = { url: null, public_id: null };
    } else if (settingsData.logo && typeof settingsData.logo === "object") {
      // Logo is already a stored image object, keep it as is
      console.log("Logo is already stored image object, preserving it");
    } else {
      // Keep existing logo if not provided in the update
      delete settingsData.logo;
    }

    // Handle stamp upload if new stamp provided (base64 string)
    if (
      settingsData.stamp &&
      typeof settingsData.stamp === "string" &&
      settingsData.stamp.startsWith("data:image")
    ) {
      console.log("Uploading new stamp to local storage...");

      // Delete old stamp if exists
      if (existingSettings.stampPublicId) {
        try {
          await deleteImage(existingSettings.stampPublicId);
        } catch (error) {
          console.log("Error deleting old stamp:", error.message);
        }
      }

      // Upload new stamp
      const stampResult = await saveImage(settingsData.stamp);
      settingsData.stamp = {
        url: stampResult.url,
        public_id: stampResult.public_id,
      };
      console.log("Stamp uploaded successfully");
    } else if (settingsData.stamp === null) {
      // Delete stamp if explicitly set to null (user clicked remove)
      if (existingSettings.stampPublicId) {
        try {
          await deleteImage(existingSettings.stampPublicId);
        } catch (error) {
          console.log("Error deleting stamp:", error.message);
        }
      }
      settingsData.stamp = { url: null, public_id: null };
    } else if (settingsData.stamp && typeof settingsData.stamp === "object") {
      // Stamp is already a stored image object, keep it as is
      console.log("Stamp is already stored image object, preserving it");
    } else {
      // Keep existing stamp if not provided in the update
      delete settingsData.stamp;
    }

    if (
      settingsData.qrCode &&
      typeof settingsData.qrCode === "string" &&
      settingsData.qrCode.startsWith("data:image")
    ) {
      console.log("Uploading new QR code to local storage...");

      // Delete old QR code if exists
      if (existingSettings.qrCodePublicId) {
        try {
          await deleteImage(existingSettings.qrCodePublicId);
        } catch (error) {
          console.log("Error deleting old QR code:", error.message);
        }
      }

      // Upload new QR code
      const qrCodeResult = await saveImage(settingsData.qrCode);
      settingsData.qrCode = {
        url: qrCodeResult.url,
        public_id: qrCodeResult.public_id,
      };
      console.log("QR code uploaded successfully");
    } else if (settingsData.qrCode === null) {
      // Delete QR code if explicitly set to null (user clicked remove)
      if (existingSettings.qrCodePublicId) {
        try {
          await deleteImage(existingSettings.qrCodePublicId);
        } catch (error) {
          console.log("Error deleting QR code:", error.message);
        }
      }
      settingsData.qrCode = { url: null, public_id: null };
    } else if (settingsData.qrCode && typeof settingsData.qrCode === "object") {
      // QR code is already a stored image object, keep it as is
      console.log("QR code is already stored image object, preserving it");
    } else {
      // Keep existing QR code if not provided in the update
      delete settingsData.qrCode;
    }

    await existingSettings.update(Settings.fromApi(settingsData));
    const settings = existingSettings;

    // Keep the business name shown in the switcher in sync with the company name
    if (settings.companyName) {
      await Business.update({ name: settings.companyName }, { where: { id: businessId } });
    }

    console.log('Settings updated successfully');
    
    return NextResponse.json({
      message: 'Settings saved successfully',
      settings: settings
    });
    
  } catch (error) {
    console.error('Error saving settings:', error);
    return NextResponse.json(
      { message: 'Error saving settings', error: error.message },
      { status: 500 }
    );
  }
}