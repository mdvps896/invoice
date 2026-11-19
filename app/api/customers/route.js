// app/api/customers/route.js
import { NextResponse } from 'next/server';
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from '@/lib/db';
import Customer from '@/models/Customer';

export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    // Get all customers (no filtering needed since we're deleting permanently)
    const customers = await Customer.findAll({ where: { businessId }, order: [['name', 'ASC']] });

    return NextResponse.json(customers);

  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const body = await request.json();
    const { name, email, phone, address, gstin } = body;

    if (!name) {
      return NextResponse.json(
        { message: 'Customer name is required' },
        { status: 400 }
      );
    }

    const customer = await Customer.create(
      { ...Customer.fromApi({ name, email, phone, address, gstin }), businessId }
    );

    return NextResponse.json(
      { 
        message: 'Customer created successfully', 
        customer 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}