import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

interface OrderItemInput {
  productId: string;
  productName: string;
  productPrice: number;
  quantity: number;
  selectedSize?: string | null;
  selectedColor?: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      paymentMethod,
      totalAmount,
      items,
    } = body;

    // Simple validation
    if (
      !customerName ||
      !customerPhone ||
      !customerAddress ||
      !items ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "Missing required order information" },
        { status: 400 }
      );
    }

    // Đơn của người đã đăng nhập sẽ thuộc về tài khoản đó.
    // userId luôn lấy từ session ở server, không tin dữ liệu client gửi lên.
    const currentUser = await getCurrentUser();

    // Create Order with associated OrderItems in a nested relation
    const order = await prisma.order.create({
      data: {
        customerName,
        customerEmail: customerEmail || "",
        customerPhone,
        customerAddress,
        paymentMethod: paymentMethod || "cod",
        totalAmount,
        userId: currentUser?.id ?? null,
        orderItems: {
          create: (items as OrderItemInput[]).map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productPrice: item.productPrice,
            quantity: item.quantity,
            selectedSize: item.selectedSize || null,
            selectedColor: item.selectedColor || null,
          })),
        },
      },
      include: {
        orderItems: true,
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      order,
    });
  } catch (error) {
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Failed to process order checkout" },
      { status: 500 }
    );
  }
}
