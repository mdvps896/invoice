// app/(User)/dashboard/products/page.jsx
'use client';
import React, { useState, useEffect } from 'react';
import { Button, Input } from "@/components/ui";
import { FaPlus, FaSearch, FaEdit, FaTrash, FaShoppingCart, FaRupeeSign, FaDollarSign, FaEuroSign, FaPoundSign, FaExclamationTriangle } from 'react-icons/fa';
import { useRouter } from 'next/navigation';

const ProductsPage = () => {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch products from API
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch('/api/products');

      if (!res.ok) {
        throw new Error('Failed to fetch products');
      }

      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getCurrencyIcon = (currency) => {
    const icons = {
      INR: FaRupeeSign,
      USD: FaDollarSign,
      EUR: FaEuroSign,
      GBP: FaPoundSign
    };
    const IconComponent = icons[currency] || FaDollarSign;
    return <IconComponent className="w-3 h-3" />;
  };

  const handleDelete = async (productId, productName) => {
    if (confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) {
      try {
        const res = await fetch(`/api/products/${productId}`, {
          method: 'DELETE',
        });

        if (res.ok) {
          fetchProducts(); // Refresh the list
          alert('Product deleted successfully!');
        } else {
          alert('Error deleting product');
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading products...</div>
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
            onClick={fetchProducts}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Products & Services</h1>
          <p className="text-gray-600">Manage your products and services</p>
        </div>
        <Button variant="plain"
          onClick={() => router.push('/dashboard/products/create')}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 mt-4 sm:mt-0"
        >
          <FaPlus className="w-4 h-4 mr-2" />
          Add Product
        </Button>
      </div>

      {/* Stats Card */}
      <div className="bg-white p-6 rounded-lg shadow-sm border mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">
              Total Products
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-2">
              {products.length}
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <FaShoppingCart className="w-6 h-6 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            type="text"
            placeholder="Search products by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FaShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {products.length === 0 ? 'No products yet' : 'No products found'}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchTerm ? 'Try changing your search term.' : 'Get started by adding your first product.'}
            </p>
            {!searchTerm && products.length === 0 && (
              <Button variant="plain"
                onClick={() => router.push('/dashboard/products/create')}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <FaPlus className="w-4 h-4 mr-2" />
                Add Your First Product
              </Button>
            )}
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div key={product._id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800 mb-1">{product.name}</h3>
                    {product.description && (
                      <p className="text-sm text-gray-600 mb-3">{product.description}</p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="plain"
                      onClick={() => router.push(`/dashboard/products/${product._id}/edit`)}
                      className="text-green-600 hover:text-green-800 p-1"
                      title="Edit Product"
                    >
                      <FaEdit className="w-4 h-4" />
                    </Button>
                    <Button variant="plain"
                      onClick={() => handleDelete(product._id, product.name)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete Product"
                    >
                      <FaTrash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center text-lg font-bold text-gray-900">
                    {getCurrencyIcon(product.currency)}
                    <span className="ml-1">{product.rate.toLocaleString()}</span>
                  </div>
                  <span className="text-xs text-gray-500 uppercase bg-gray-100 px-2 py-1 rounded">
                    {product.currency}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                  <Button variant="plain"
                    onClick={() => router.push(`/dashboard/invoices/create?productId=${product._id}`)}
                    className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Use in Invoice
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProductsPage;