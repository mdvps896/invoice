"use client";
import React, { useState, useEffect } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import {
  FaSave,
  FaUpload,
  FaBuilding,
  FaMapMarkerAlt,
  FaIdCard,
  FaPhone,
  FaEnvelope,
  FaGlobe,
  FaStamp,
  FaQrcode,
  FaTrash,
} from "react-icons/fa";

const SettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [stampPreview, setStampPreview] = useState(null);
  const [qrCodePreview, setQrCodePreview] = useState(null);

  // Business info: used to show "Delete business" for every business except the main one
  const [biz, setBiz] = useState(null); // { id, name, isMain }
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/businesses")
      .then((r) => r.json())
      .then((d) => {
        const active = d.businesses?.find((b) => b._id === d.activeId);
        if (active) setBiz({ id: active._id, name: active.name, isMain: d.activeId === d.mainId });
      })
      .catch(() => {});
  }, []);

  const handleDeleteBusiness = async () => {
    if (!biz || biz.isMain || deleting) return;
    const typed = window.prompt(
      `This permanently deletes "${biz.name}" with ALL its customers, services, invoices, spending and settings. This cannot be undone.

Type the business name to confirm:`
    );
    if (typed === null) return;
    if (typed.trim() !== biz.name.trim()) {
      alert("The name did not match. Nothing was deleted.");
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/businesses/${biz.id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "Could not delete the business");
      }
      // Full reload so nothing from the deleted business stays on screen
      window.location.href = "/dashboard";
    } catch (e) {
      alert(e.message);
      setDeleting(false);
    }
  };

  const [settings, setSettings] = useState({
    companyName: "MD Consultancy",
    gstNumber: "",
    phone: "",
    email: "",
    website: "",
    address: {
      street: "",
      city: "",
      state: "",
      pincode: "",
      country: "India",
    },
    termsAndConditions: `1. Payment is due within 15 days of invoice date.
2. Late payments are subject to interest charges of 1.5% per month.
3. All taxes as applicable by government regulations.
4. Goods once sold will not be taken back.`,
    bankDetails: {
      accountName: "",
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      branch: "",
    },
  });

  // Fetch settings from MongoDB on component mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/settings");

      if (res.ok) {
        const data = await res.json();
        console.log("Fetched settings:", data);

        // Check the actual structure
        console.log("Logo structure:", data.logo);
        console.log("Stamp structure:", data.stamp);
        console.log("QR Code structure:", data.qrCode);

        // Use the settings directly from response
        setSettings(data);

        // Set logo preview if exists
        if (data.logo && data.logo.url) {
          setLogoPreview(data.logo.url);
        } else {
          setLogoPreview(null);
        }

        // Set stamp preview if exists
        if (data.stamp && data.stamp.url) {
          setStampPreview(data.stamp.url);
        } else {
          setStampPreview(null);
        }

        // Set QR code preview if exists
        if (data.qrCode && data.qrCode.url) {
          setQrCodePreview(data.qrCode.url);
        } else {
          setQrCodePreview(null);
        }
      } else {
        console.error("Failed to fetch settings from API");
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [name]: value,
      },
    }));
  };

  const handleBankDetailsChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      bankDetails: {
        ...prev.bankDetails,
        [name]: value,
      },
    }));
  };

  const handleImageUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        alert("Please upload an image file (PNG, JPG, JPEG)");
        return;
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert("Please upload an image smaller than 2MB");
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target.result;

        if (type === "logo") {
          setLogoPreview(imageData);
        } else if (type === "stamp") {
          setStampPreview(imageData);
        } else if (type === "qrCode") {
          setQrCodePreview(imageData);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const settingsToSave = {
        ...settings,
      };

      // Check if logo was changed (compare preview with original)
      const currentLogoUrl = settings.logo?.url;
      if (
        logoPreview &&
        logoPreview !== currentLogoUrl &&
        logoPreview.startsWith("data:image")
      ) {
        settingsToSave.logo = logoPreview; // New base64 image
      } else if (logoPreview === null && currentLogoUrl) {
        settingsToSave.logo = null; // Remove logo
      }
      // If logoPreview === currentLogoUrl, no change needed

      // Check if stamp was changed
      const currentStampUrl = settings.stamp?.url;
      if (
        stampPreview &&
        stampPreview !== currentStampUrl &&
        stampPreview.startsWith("data:image")
      ) {
        settingsToSave.stamp = stampPreview;
      } else if (stampPreview === null && currentStampUrl) {
        settingsToSave.stamp = null;
      }

      // Check if QR code was changed
      const currentQrCodeUrl = settings.qrCode?.url;
      if (
        qrCodePreview &&
        qrCodePreview !== currentQrCodeUrl &&
        qrCodePreview.startsWith("data:image")
      ) {
        settingsToSave.qrCode = qrCodePreview;
      } else if (qrCodePreview === null && currentQrCodeUrl) {
        settingsToSave.qrCode = null;
      }

      console.log("Saving settings with images...", {
        logoChanged: !!settingsToSave.logo,
        stampChanged: !!settingsToSave.stamp,
        qrCodeChanged: !!settingsToSave.qrCode,
      });

      const res = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settingsToSave),
      });

      const data = await res.json();

      if (res.ok) {
        alert("Settings saved successfully!");
        await fetchSettings();
      } else {
        alert(data.message || "Error saving settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Error saving settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const removeImage = (type) => {
    if (type === "logo") {
      setLogoPreview(null);
    } else if (type === "stamp") {
      setStampPreview(null);
    } else if (type === "qrCode") {
      setQrCodePreview(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
            <p className="text-gray-600">Customize your company details</p>
          </div>
          <Button variant="plain"
            disabled
            className="flex items-center px-4 py-2 bg-blue-400 text-white rounded-md"
          >
            <FaSave className="w-4 h-4 mr-2" />
            Loading...
          </Button>
        </div>
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
          <p className="text-gray-600">Customize your company details</p>
        </div>
        <Button variant="plain"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
        >
          <FaSave className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="space-y-6">
        {/* Company Logo */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaUpload className="w-5 h-5 mr-2" />
            Company Logo
          </h2>
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="flex-shrink-0">
              {logoPreview ? (
                <div className="relative">
                  <img
                    src={logoPreview}
                    alt="Company Logo"
                    className="w-32 h-32 object-contain border rounded-lg"
                  />
                  <Button variant="plain"
                    onClick={() => removeImage("logo")}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </Button>
                </div>
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400">
                  No Logo
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-3">
                <strong>Upload your company banner logo</strong> that will
                appear as a full-width header on invoices.
                <br />
                Max 2MB. The banner will stretch to full page width in PDFs.
              </p>
              <label className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 cursor-pointer transition-colors">
                <FaUpload className="w-4 h-4 mr-2" />
                Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "logo")}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Company Stamp */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaStamp className="w-5 h-5 mr-2" />
            Company Stamp
          </h2>
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="flex-shrink-0">
              {stampPreview ? (
                <div className="relative">
                  <img
                    src={stampPreview}
                    alt="Company Stamp"
                    className="w-32 h-32 object-contain border rounded-lg"
                  />
                  <Button variant="plain"
                    onClick={() => removeImage("stamp")}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </Button>
                </div>
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400">
                  No Stamp
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-3">
                <strong>Upload your company stamp</strong> that will appear on
                invoices.
                <br />
                <strong>Recommended:</strong> PNG with transparent background.
                <br />
                <strong>Size:</strong> Recommended 200x200px to 300x300px.
                <br />
                Max 2MB. The stamp will appear in the bottom section of
                invoices.
              </p>
              <label className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 cursor-pointer transition-colors">
                <FaUpload className="w-4 h-4 mr-2" />
                Upload Stamp
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "stamp")}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaQrcode className="w-5 h-5 mr-2" />
            QR Code
          </h2>
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="flex-shrink-0">
              {qrCodePreview ? (
                <div className="relative">
                  <img
                    src={qrCodePreview}
                    alt="QR Code"
                    className="w-32 h-32 object-contain border rounded-lg"
                  />
                  <Button variant="plain"
                    onClick={() => removeImage("qrCode")}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </Button>
                </div>
              ) : (
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400">
                  No QR Code
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-3">
                <strong>Upload your payment QR code</strong> that will appear on
                invoices for easy payment scanning.
                <br />
                <strong>Recommended:</strong> Square QR code image (UPI, PayPal,
                etc.)
                <br />
                <strong>Format:</strong> PNG, JPG, or JPEG
                <br />
                <strong>Size:</strong> Recommended 200x200px to 300x300px.
                <br />
                Max 2MB. The QR code will appear in the payment section of
                invoices.
              </p>
              <label className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 cursor-pointer transition-colors">
                <FaUpload className="w-4 h-4 mr-2" />
                Upload QR Code
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "qrCode")}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Company Information */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaBuilding className="w-5 h-5 mr-2" />
            Company Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name *
              </label>
              <Input
                type="text"
                name="companyName"
                value={settings.companyName}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                GST Number
              </label>
              <Input
                type="text"
                name="gstNumber"
                value={settings.gstNumber}
                onChange={handleInputChange}
                placeholder="07AABCU9603R1ZM"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                <FaPhone className="w-4 h-4 mr-1 text-gray-400" />
                Phone Number
              </label>
              <Input
                type="tel"
                name="phone"
                value={settings.phone}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                <FaEnvelope className="w-4 h-4 mr-1 text-gray-400" />
                Email Address
              </label>
              <Input
                type="email"
                name="email"
                value={settings.email}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                <FaGlobe className="w-4 h-4 mr-1 text-gray-400" />
                Website
              </label>
              <Input
                type="url"
                name="website"
                value={settings.website}
                onChange={handleInputChange}
                placeholder="https://example.com"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Company Address */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaMapMarkerAlt className="w-5 h-5 mr-2" />
            Company Address
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Street Address
              </label>
              <Input
                type="text"
                name="street"
                value={settings.address.street}
                onChange={handleAddressChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City
              </label>
              <Input
                type="text"
                name="city"
                value={settings.address.city}
                onChange={handleAddressChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                State
              </label>
              <Input
                type="text"
                name="state"
                value={settings.address.state}
                onChange={handleAddressChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                PIN Code
              </label>
              <Input
                type="text"
                name="pincode"
                value={settings.address.pincode}
                onChange={handleAddressChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country
              </label>
              <Input
                type="text"
                name="country"
                value={settings.address.country}
                onChange={handleAddressChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Terms & Conditions */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Terms & Conditions
          </h2>
          <Textarea
            name="termsAndConditions"
            value={settings.termsAndConditions}
            onChange={handleInputChange}
            rows="6"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your terms and conditions that will appear on invoices..."
          />
        </div>

        {/* Bank Details (Optional) */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaIdCard className="w-5 h-5 mr-2" />
            Bank Details (Optional)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Name
              </label>
              <Input
                type="text"
                name="accountName"
                value={settings.bankDetails.accountName}
                onChange={handleBankDetailsChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bank Name
              </label>
              <Input
                type="text"
                name="bankName"
                value={settings.bankDetails.bankName}
                onChange={handleBankDetailsChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Number
              </label>
              <Input
                type="text"
                name="accountNumber"
                value={settings.bankDetails.accountNumber}
                onChange={handleBankDetailsChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                IFSC Code
              </label>
              <Input
                type="text"
                name="ifscCode"
                value={settings.bankDetails.ifscCode}
                onChange={handleBankDetailsChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Branch
              </label>
              <Input
                type="text"
                name="branch"
                value={settings.bankDetails.branch}
                onChange={handleBankDetailsChange}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button variant="plain"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
          >
            <FaSave className="w-4 h-4 mr-2" />
            {saving ? "Saving Settings..." : "Save All Settings"}
          </Button>
        </div>

        {/* Danger zone: not shown for the main business (MD Consultancy) */}
        {biz && !biz.isMain && (
          <div className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
            <h2 className="text-lg font-semibold text-red-700 mb-1 flex items-center">
              <FaTrash className="w-4 h-4 mr-2" />
              Delete this business
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Permanently deletes <b>{biz.name}</b> with all its customers, services, invoices,
              spending and settings. This cannot be undone.
            </p>
            <Button
              variant="plain"
              onClick={handleDeleteBusiness}
              disabled={deleting}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-300 transition-colors"
            >
              <FaTrash className="w-4 h-4 mr-2" />
              {deleting ? "Deleting..." : "Delete business"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
