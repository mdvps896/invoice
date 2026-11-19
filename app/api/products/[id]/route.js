// app/api/products/[id]/route.js
import { NextResponse } from 'next/server';
import { getActiveBusinessId } from "@/lib/business";
import connectToDatabase from '@/lib/db';
import Product from '@/models/Product';

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const businessId = await getActiveBusinessId();
    
    const { id } = await params;

    const product = await Product.findOne({ where: { id, businessId } });

    if (!product) {
      return NextResponse.json(
        { message: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(product);

  } catch (error) {
    console.error('Error fetching product:', error);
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

    const product = await Product.findOne({ where: { id, businessId } });

    if (!product) {
      return NextResponse.json(
        { message: 'Product not found' },
        { status: 404 }
      );
    }

    await product.update(Product.fromApi(body));

    return NextResponse.json(
      { message: 'Product updated successfully', product },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error updating product:', error);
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

    const product = await Product.findOne({ where: { id, businessId } });

    if (!product) {
      return NextResponse.json(
        { message: 'Product not found' },
        { status: 404 }
      );
    }

    await product.destroy();

    return NextResponse.json(
      { message: 'Product deleted successfully' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}