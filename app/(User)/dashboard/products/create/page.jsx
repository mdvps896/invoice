// app/(User)/dashboard/items/create/page.jsx
'use client';
import React, { useState } from 'react';
import { Button, Input, NativeSelect, Textarea } from "@/components/ui";
import { FaSave, FaTimes, FaShoppingCart } from 'react-icons/fa';
import { useRouter } from 'next/navigation';

const CreateItem = () => {
  const router = useRouter();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    rate: '',
    currency: 'INR'
  });

  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const itemData = {
        ...formData,
        rate: parseFloat(formData.rate)
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(itemData),
      });

      if (res.ok) {
        router.push('/dashboard/products');
      } else {
        const error = await res.json();
        alert(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error('Error creating item:', error);
      alert('Error creating item. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Add New Item</h1>
        <Button variant="plain"
          onClick={() => router.back()}
          className="flex items-center px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          <FaTimes className="w-4 h-4 mr-2" />
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border">
        {/* Item Information */}
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Item Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Item Name *
              </label>
              <Input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                placeholder="e.g., Web Development, Consultation, Design Service"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <Textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="3"
                placeholder="Brief description of the item or service..."
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rate *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {formData.currency === 'INR' ? '₹' : 
                     formData.currency === 'USD' ? '$' :
                     formData.currency === 'EUR' ? '€' : '£'}
                  </span>
                  <Input
                    type="number"
                    name="rate"
                    value={formData.rate}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="1"
                    placeholder="0"
                    className="w-full border border-gray-300 rounded-md pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency *
                </label>
                <NativeSelect
                  name="currency"
                  value={formData.currency}
                  onChange={handleInputChange}
                  required
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="INR">Indian Rupee (₹)</option>
                  <option value="USD">US Dollar ($)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="GBP">British Pound (£)</option>
                </NativeSelect>
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="p-6 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Preview</h3>
          <div className="bg-white p-4 rounded border">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold text-gray-800">
                  {formData.name || 'Item Name'}
                </h4>
                {formData.description && (
                  <p className="text-sm text-gray-600 mt-1">
                    {formData.description}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-800">
                  {formData.currency === 'INR' ? '₹' : 
                   formData.currency === 'USD' ? '$' :
                   formData.currency === 'EUR' ? '€' : '£'}
                  {formData.rate || '0'}
                </p>
                <p className="text-sm text-gray-500">per unit</p>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="p-6 bg-gray-50">
          <div className="flex justify-end space-x-4">
            <Button variant="plain"
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button variant="plain"
              type="submit"
              disabled={loading || !formData.name || !formData.rate}
              className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              <FaSave className="w-4 h-4 mr-2" />
              {loading ? 'Saving...' : 'Save Item'}
            </Button>
          </div>
        </div>
      </form>

      {/* Quick Tips */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-800 mb-3 flex items-center">
          <FaShoppingCart className="w-5 h-5 mr-2" />
          Tips for Adding Items
        </h3>
        <ul className="text-sm text-blue-700 space-y-2">
          <li>• Use clear, descriptive names for easy selection in invoices</li>
          <li>• Include detailed descriptions to avoid confusion</li>
          <li>• Set standard rates for consistent pricing</li>
          <li>• Choose the currency you most commonly use</li>
        </ul>
      </div>
    </div>
  );
};

export default CreateItem;