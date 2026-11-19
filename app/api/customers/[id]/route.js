// app/api/customers/[id]/route.js
import { NextResponse } from 'next/server';
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from '@/lib/db';
import Customer from '@/models/Customer';

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const { id } = await params;

    console.log('Fetching customer with ID:', id);

    const customer = await Customer.findOne({ where: { id, businessId } });

    if (!customer) {
      return NextResponse.json(
        { message: 'Customer not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(customer);

  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const { id } = await params;
    const body = await request.json();

    console.log('Updating customer with ID:', id);

    const customer = await Customer.findOne({ where: { id, businessId } });

    if (!customer) {
      return NextResponse.json(
        { message: 'Customer not found' },
        { status: 404 }
      );
    }

    await customer.update(Customer.fromApi(body));

    return NextResponse.json(
      { message: 'Customer updated successfully', customer },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const { id } = await params;

    console.log('Deleting customer with ID:', id);

    // PERMANENT DELETE - Remove from database completely
    const customer = await Customer.findOne({ where: { id, businessId } });

    if (!customer) {
      return NextResponse.json(
        { message: 'Customer not found' },
        { status: 404 }
      );
    }

    await customer.destroy();

    return NextResponse.json(
      { message: 'Customer deleted successfully' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}