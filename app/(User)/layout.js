// app/(User)/layout.jsx
'use client';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from "@/components/ui";
import React, { useState, useEffect } from 'react';
import '@/lib/clientFetchCache';
import BusinessSwitcher from './BusinessSwitcher';
import { Toaster } from '@/components/ui';
import { 
  FaHome, 
  FaFileInvoice, 
  FaUsers, 
  FaSignOutAlt,
  FaCog,
  FaBars,
  FaTimes,
  FaChartBar,
  FaChartLine
} from 'react-icons/fa';
import { IoMdAdd, IoMdDocument } from "react-icons/io";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Set after mount: the server and the browser format dates differently (hydration mismatch)
  const [today, setToday] = useState('');
  useEffect(() => {
    setToday(new Date().toLocaleDateString('en-GB'));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // Function to check if a link is active
  const isActiveLink = (href) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    return pathname.startsWith(href);
  };

  // Navigation items array for easier management
  const navItems = [  
    { href: '/dashboard', label: 'Dashboard', icon: FaHome },
    { href: '/dashboard/invoices', label: 'Invoices', icon: FaFileInvoice },
    { href: '/dashboard/customers', label: 'Customers', icon: FaUsers },
    { href: '/dashboard/products', label: 'Services', icon: IoMdAdd },
    { href: '/dashboard/reports', label: 'Reports', icon: FaChartBar },
    { href: '/dashboard/settings', label: 'Settings', icon: FaCog },
    { href: '/dashboard/profits', label: 'Profits', icon:  FaChartLine}, 
  ];

  // Sidebar component to avoid duplication
  const Sidebar = () => (
    <div className="w-64 bg-blue-950 shadow-lg text-white">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-white">Invoice</h1>
        <p className="text-sm text-white">Dashboard</p>
      </div>
      
      <nav className="mt-6">
        <div className="px-6 py-3">
          <p className="text-xs font-semibold text-white uppercase">Main</p>
        </div>
        
        {navItems.slice(0, 5).map((item) => {
          const IconComponent = item.icon;
          const isActive = isActiveLink(item.href);
          
          return (
            <a 
              key={item.href}
              href={item.href} 
              className={`flex items-center px-6 py-3 transition-colors ${
                isActive 
                  ? 'text-blue-700 bg-blue-50 border-r-4 border-blue-500' 
                  : 'text-white hover:bg-lime-500'
              }`}
              onClick={closeSidebar}
            >
              <IconComponent className="w-5 h-5" />
              <span className="mx-3 font-medium ">{item.label}</span>
            </a>
          );
        })}

        <div className="px-6 py-3 mt-6">
          <p className="text-xs font-semibold text-white uppercase">Settings</p>
        </div>

        {navItems.slice(5).map((item) => {
          const IconComponent = item.icon;
          const isActive = isActiveLink(item.href);
          
          return (
            <a 
              key={item.href}
              href={item.href} 
              className={`flex items-center px-6 py-3 transition-colors ${
                isActive 
                  ? 'text-blue-700 bg-blue-50 border-r-4 border-blue-500' 
                  : 'text-white hover:bg-black'
              }`}
              onClick={closeSidebar}
            >
              <IconComponent className="w-5 h-5" />
              <span className="mx-3 font-medium">{item.label}</span>
            </a>
          );
        })}

        <Button variant="plain" 
          onClick={handleLogout}
          className="flex items-center w-full px-6 py-3 text-white hover:bg-black transition-colors"
        >
          <FaSignOutAlt className="w-5 h-5" />
          <span className="mx-3 font-medium">Logout</span>
        </Button>
      </nav>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={toggleSidebar}
        ></div>
      )}

      {/* Sidebar for Desktop */}
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Sidebar for Mobile */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:hidden
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center">
              {/* Mobile Menu Button */}
              <Button variant="plain"
                onClick={toggleSidebar}
                className="lg:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100 mr-3"
              >
                {sidebarOpen ? (
                  <FaTimes className="w-5 h-5" />
                ) : (
                  <FaBars className="w-5 h-5" />
                )}
              </Button>
              
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Welcome back, MD! 👋</h2>
                <p className="text-sm text-gray-600">Here's Your Dashboard</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600 hidden md:block">
                {today}
              </span>
              <BusinessSwitcher />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
        <Toaster />
      </div>
    </div>
  );
}