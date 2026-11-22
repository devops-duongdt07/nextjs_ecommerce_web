# nextjs_ecommerce_web
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Đăng nhập quản trị

Khu vực `/admin` và các API ghi (thêm/sửa/xoá sản phẩm, danh mục) được bảo vệ bằng Supabase Auth.

**Tạo tài khoản:** đăng nhập bằng một tài khoản admin, vào `/admin/users` để thêm người dùng mới, cấp/thu hồi quyền quản trị hoặc xoá tài khoản. Không cần mở Supabase Dashboard.

Nếu chưa có admin đầu tiên, tạo thủ công một lần trong Supabase Dashboard → **Authentication → Users → Add user** (bật *Auto Confirm*), rồi cấp quyền bằng terminal:

```bash
pnpm admin:grant admin@vibecart.vn
# thu hồi quyền:
pnpm admin:grant admin@vibecart.vn none
```

Sau khi đổi role, user cần đăng xuất rồi đăng nhập lại (JWT cũ chưa chứa role mới). Để nhận được email đặt lại mật khẩu, thêm `http://localhost:3000/auth/callback` vào **Authentication → URL Configuration → Redirect URLs**.

Quyền admin nằm trong `app_metadata.role` của Supabase (người dùng không tự sửa được), không lưu trong database Prisma.

## Tài khoản người dùng

- `/account`: đổi họ tên (lưu ở Supabase `user_metadata.full_name`) và đổi mật khẩu (cần nhập đúng mật khẩu hiện tại).
- `/account/orders`: danh sách đơn hàng đặt khi đang đăng nhập. Khách vẫn checkout được, nhưng đơn của khách (`userId = null`) không hiện trong tài khoản.
- Giỏ hàng và yêu thích:
  - Chưa đăng nhập: lưu `localStorage`.
  - Đã đăng nhập: lưu ở PostgreSQL (`CartItem`, `WishlistItem`) và đồng bộ giữa các thiết bị.
  - Khi đăng nhập, dữ liệu server được ưu tiên; giỏ khách trong `localStorage` bị bỏ.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on VercelÍ›

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
