export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  category: string;
  images: string[];
  rating: {
    rate: number;
    count: number;
  };
  sizes?: string[];
  colors?: ProductColor[];
  featured?: boolean;
  details?: string[];
}

export const CATEGORIES = [
  { id: "all", name: "Tất cả" },
  { id: "clothing", name: "Thời trang" },
  { id: "electronics", name: "Thiết bị điện tử" },
  { id: "shoes", name: "Giày dép" },
  { id: "accessories", name: "Phụ kiện" },
];

export const PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "Áo Khoác Bomber Minimalist",
    price: 650000,
    originalPrice: 850000,
    description: "Áo khoác bomber mang phong cách tối giản nhưng vô cùng sang trọng. Chất liệu vải kaki chống thấm nhẹ, form dáng cứng cáp và hiện đại, thích hợp cho cả nam và nữ.",
    category: "clothing",
    images: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.8,
      count: 124
    },
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Đen", hex: "#000000" },
      { name: "Xanh Olive", hex: "#556B2F" },
      { name: "Xám", hex: "#808080" }
    ],
    featured: true,
    details: [
      "Chất liệu: 100% Polyester cao cấp chống nhăn",
      "Thiết kế túi khóa kéo hai bên hông tiện dụng",
      "Bo chun cổ tay và gấu áo dày dặn, co giãn tốt",
      "Lớp lót bên trong thoáng khí, không gây bí bách"
    ]
  },
  {
    id: "p2",
    name: "Tai Nghe Không Dây Noise-Cancelling Pro",
    price: 3200000,
    originalPrice: 3800000,
    description: "Trải nghiệm âm thanh đỉnh cao với công nghệ chống ồn chủ động (ANC) thế hệ mới. Thời lượng pin cực khủng lên đến 40 giờ liên tục và thiết kế đệm tai êm ái.",
    category: "electronics",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.9,
      count: 98
    },
    colors: [
      { name: "Đen Matte", hex: "#1a1a1a" },
      { name: "Trắng Bạc", hex: "#e5e7eb" }
    ],
    featured: true,
    details: [
      "Công nghệ khử tiếng ồn ANC thông minh điều chỉnh theo môi trường",
      "Driver 40mm mang lại âm bass sâu lắng và âm treble trong trẻo",
      "Hỗ trợ sạc nhanh: 10 phút sạc cho 5 giờ sử dụng",
      "Kết nối Bluetooth 5.2 ổn định trong phạm vi 10 mét"
    ]
  },
  {
    id: "p3",
    name: "Giày Sneaker Streetwear Retro",
    price: 1250000,
    description: "Thiết kế lấy cảm hứng từ thập niên 90 với các đường nét retro cá tính. Lớp đệm chân êm ái cùng đế cao su chống trượt giúp bạn tự tin di chuyển suốt cả ngày dài.",
    category: "shoes",
    images: [
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.7,
      count: 215
    },
    sizes: ["39", "40", "41", "42", "43"],
    colors: [
      { name: "Trắng Phối Đỏ", hex: "#dc2626" },
      { name: "Trắng Phối Xanh", hex: "#2563eb" },
      { name: "Full Trắng", hex: "#f3f4f6" }
    ],
    featured: true,
    details: [
      "Chất liệu da lộn phối lưới thể thao thoáng khí",
      "Đế giữa bằng chất liệu EVA siêu nhẹ nâng đỡ bàn chân",
      "Đế ngoài cao su vulcanized tăng độ bám và độ bền",
      "Kiểu dáng năng động dễ kết hợp với nhiều outfit"
    ]
  },
  {
    id: "p4",
    name: "Balo Thời Trang Chống Nước TechPack",
    price: 890000,
    originalPrice: 1100000,
    description: "Balo chuyên dụng cho dân công nghệ và du lịch ngắn ngày. Tích hợp ngăn chống sốc laptop 15.6 inch riêng biệt cùng cổng sạc USB tiện dụng ở phía ngoài.",
    category: "accessories",
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.6,
      count: 76
    },
    colors: [
      { name: "Xám Carbon", hex: "#4b5563" },
      { name: "Đen Jet", hex: "#111827" }
    ],
    featured: false,
    details: [
      "Chất liệu vải Oxford 1680D chống nước, chống xước",
      "Quai đeo thiết kế dạng chữ S phân bổ lực đều, đệm mút tổ ong thoáng mát",
      "Ngăn ẩn an toàn phía sau lưng để đựng ví, điện thoại",
      "Kích thước: 45 x 30 x 15 cm"
    ]
  },
  {
    id: "p5",
    name: "Bàn Phím Cơ Không Dây Aesthetic G75",
    price: 1850000,
    description: "Bàn phím cơ layout 75% gọn gàng, sở hữu thiết kế retro cực kỳ cá tính với màu sắc pastel trang nhã. Hot-swap toàn bộ switch cùng đèn LED RGB rực rỡ.",
    category: "electronics",
    images: [
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.8,
      count: 45
    },
    colors: [
      { name: "Chalk White", hex: "#f3f4f6" },
      { name: "Mint Green", hex: "#a7f3d0" }
    ],
    featured: false,
    details: [
      "Kết nối 3 chế độ: Bluetooth 5.0, Wireless 2.4Ghz và cáp Type-C",
      "Keycap PBT Double-shot độ bền cao, không lo phai chữ",
      "Gateron Yellow Switch đã được lube sẵn, cho cảm giác gõ êm mượt",
      "Dung lượng pin 4000mAh sử dụng lên đến hàng tuần"
    ]
  },
  {
    id: "p6",
    name: "Kính Râm Thời Trang Urban Shield",
    price: 450000,
    originalPrice: 600000,
    description: "Bảo vệ đôi mắt của bạn khỏi tia UV có hại với phong cách thời thượng. Gọng kính bằng chất liệu hợp kim siêu nhẹ và bền bỉ kết hợp mắt kính phân cực chống lóa.",
    category: "accessories",
    images: [
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.5,
      count: 152
    },
    colors: [
      { name: "Gọng Vàng / Kính Đen", hex: "#d97706" },
      { name: "Full Đen", hex: "#000000" }
    ],
    featured: true,
    details: [
      "Mắt kính Polarized chống tia cực tím UV400 tuyệt đối",
      "Gọng kính Acetate cao cấp dẻo dai và chịu lực tốt",
      "Đệm mũi silicon êm ái, chống trơn trượt hiệu quả",
      "Đi kèm hộp đựng da và khăn lau kính microfiber"
    ]
  },
  {
    id: "p7",
    name: "Áo Thun Premium Cotton Oversize",
    price: 290000,
    description: "Chiếc áo thun cơ bản nhưng không thể thiếu trong tủ đồ. Sử dụng chất liệu cotton 100% 2 chiều dày dặn, thấm hút mồ hôi và thoáng mát.",
    category: "clothing",
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.7,
      count: 310
    },
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Trắng", hex: "#ffffff" },
      { name: "Đen", hex: "#000000" },
      { name: "Kem", hex: "#f5f5dc" }
    ],
    featured: false,
    details: [
      "Định lượng vải 250gsm dày dặn, đứng form",
      "Cổ áo bo gân dày 3cm chống nhão sau nhiều lần giặt",
      "Form dáng oversize rộng rãi, thoải mái vận động",
      "Đường may hai kim tỉ mỉ và chắc chắn"
    ]
  },
  {
    id: "p8",
    name: "Đồng Hồ Thông Minh Sport Watch Elite",
    price: 2450000,
    originalPrice: 2990000,
    description: "Người bạn đồng hành hoàn hảo cho sức khỏe của bạn. Đo nhịp tim 24/7, theo dõi giấc ngủ, hỗ trợ hơn 100 chế độ tập luyện thể thao chuyên nghiệp và chống nước 5ATM.",
    category: "electronics",
    images: [
      "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&auto=format&fit=crop&q=80"
    ],
    rating: {
      rate: 4.6,
      count: 89
    },
    colors: [
      { name: "Đen Sport", hex: "#000000" },
      { name: "Xanh Navy", hex: "#000080" },
      { name: "Hồng Rose Gold", hex: "#b76e79" }
    ],
    featured: true,
    details: [
      "Màn hình AMOLED 1.43 inch luôn hiển thị (Always-on Display)",
      "Đo SpO2 nồng độ oxy trong máu và đo mức độ căng thẳng",
      "GPS độc lập có độ chính xác cao giúp ghi lại lộ trình chạy bộ",
      "Thời lượng pin lên tới 14 ngày ở chế độ sử dụng cơ bản"
    ]
  }
];
