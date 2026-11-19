// app/(User)/dashboard/products/[id]/edit/page.jsx
'use client';
import React, { useState, useEffect } from 'react';
import { Button, Input, NativeSelect, Textarea } from "@/components/ui";
import { FaSave, FaTimes, FaShoppingCart, FaTrash, FaExclamationTriangle } from 'react-icons/fa';
import { useRouter, useParams } from 'next/navigation';

const EditProduct = () => {
  const router = useRouter();
  const params = useParams();
  const productId = params.id;
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    rate: '',
    currency: 'INR'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  // Fetch product data
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError('');
        
        console.log('Fetching product with ID:', productId);
        
        const res = await fetch(`/api/products/${productId}`);
        
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || 'Failed to fetch product');
        }
        
        const product = await res.json();
        console.log('Product data received:', product);
        
        setFormData({
          name: product.name || '',
          description: product.description || '',
          rate: product.rate || '',
          currency: product.currency || 'INR'
        });
      } catch (error) {
        console.error('Error fetching product:', error);
        setError(error.message || 'Error loading product data');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }
    if (!formData.rate || formData.rate <= 0) {
      newErrors.rate = 'Rate must be greater than 0';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSaving(true);

    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          rate: parseFloat(formData.rate)
        }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push('/dashboard/products');
      } else {
        alert(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Error updating product. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      try {
        const res = await fetch(`/api/products/${productId}`, {
          method: 'DELETE',
        });

        if (res.ok) {
          router.push('/dashboard/products');
        } else {
          const errorData = await res.json();
          alert(`Error: ${errorData.message}`);
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product. Please check console for details.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading product data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <FaExclamationTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-lg text-red-600 mb-4">{error}</p>
          <Button variant="plain"
            onClick={() => router.push('/dashboard/products')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Edit Product</h1>
        <div className="flex items-center space-x-3">
          <Button variant="plain"
            onClick={handleDelete}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            <FaTrash className="w-4 h-4 mr-2" />
            Delete
          </Button>
          <Button variant="plain"
            onClick={() => router.back()}
            className="flex items-center px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            <FaTimes className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border">
        {/* Product Information */}
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaShoppingCart className="w-5 h-5 mr-2" />
            Product Information
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name *
              </label>
              <Input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                placeholder="e.g., Web Development, Consultation, Design Service"
                className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.name ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.name && (
                <p className="text-red-600 text-sm mt-1">{errors.name}</p>
              )}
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
                placeholder="Brief description of the product or service..."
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
                    className={`w-full border rounded-md pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.rate ? 'border-red-300' : 'border-gray-300'
                    }`}
                  />
                </div>
                {errors.rate && (
                  <p className="text-red-600 text-sm mt-1">{errors.rate}</p>
                )}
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
                  {formData.name || 'Product Name'}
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
              disabled={saving || !formData.name || !formData.rate}
              className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              <FaSave className="w-4 h-4 mr-2" />
              {saving ? 'Updating...' : 'Update Product'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default EditProduct;