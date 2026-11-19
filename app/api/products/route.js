// app/api/products/route.js
import { NextResponse } from 'next/server';
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from '@/lib/db';
import Product from '@/models/Product';

export async function GET() {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const products = await Product.findAll({ where: { businessId }, order: [['name', 'ASC']] });

    return NextResponse.json(products);

  } catch (error) {
    console.error('Error fetching products:', error);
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
    const { name, description, rate, currency } = body;

    if (!name || rate === undefined) {
      return NextResponse.json(
        { message: 'Name and rate are required' },
        { status: 400 }
      );
    }

    const product = await Product.create(
      { ...Product.fromApi({ name, description, rate, currency }), businessId }
    );

    return NextResponse.json(
      { 
        message: 'Product created successfully', 
        product 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}