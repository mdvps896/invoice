// app/api/customers/[id]/invoices/route.js
import { NextResponse } from 'next/server';
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from '@/lib/db';
import { Op } from 'sequelize';
import Invoice, { InvoiceItem } from '@/models/Invoice';
import Customer from '@/models/Customer';

export async function GET(request, context) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    // Get the ID from the context params
    const { id } = await context.params;
    
    console.log('Fetching invoices for customer ID:', id);
    
    if (!id) {
      return NextResponse.json(
        { message: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Get the customer details
    const customer = await Customer.findOne({ where: { id, businessId }, attributes: ['id', 'name'] });
    
    if (!customer) {
      console.log('Customer not found for ID:', id);
      return NextResponse.json(
        { message: 'Customer not found' },
        { status: 404 }
      );
    }

    console.log('Customer found:', customer.name);

    // Get invoices for this customer
    const customerInvoices = await Invoice.findAll({
      where: {
        businessId,
        [Op.or]: [
          { customerId: customer.id },
          { customerName: customer.name }
        ]
      },
      order: [['date', 'DESC']],
      include: [{ model: InvoiceItem, as: 'items' }],
    });

    console.log('Filtered invoices count:', customerInvoices.length);

    return NextResponse.json(customerInvoices);

  } catch (error) {
    console.error('Error fetching customer invoices:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}