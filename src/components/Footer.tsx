"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer className="w-full border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 sm:grid-cols-2">
          {/* Brand Column */}
          <div className="flex flex-col gap-4">
            <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-xl font-black tracking-tight text-transparent dark:from-violet-400 dark:to-indigo-400">
              VIBECART.
            </span>
            <p className="text-sm leading-relaxed">
              VibeCart mang lại trải nghiệm mua sắm hiện đại, tinh tế với các sản phẩm được chọn lọc kỹ càng, chất lượng chuẩn quốc tế và phong cách thời thượng nhất.
            </p>
            <div className="flex items-center gap-3 mt-2">
              <a href="#" className="rounded-full bg-zinc-200/50 p-2 text-zinc-600 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500 dark:hover:text-white" aria-label="Facebook">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
                </svg>
              </a>
              <a href="#" className="rounded-full bg-zinc-200/50 p-2 text-zinc-600 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500 dark:hover:text-white" aria-label="Instagram">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a href="#" className="rounded-full bg-zinc-200/50 p-2 text-zinc-600 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500 dark:hover:text-white" aria-label="Twitter">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="rounded-full bg-zinc-200/50 p-2 text-zinc-600 transition-colors hover:bg-indigo-600 hover:text-white dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500 dark:hover:text-white" aria-label="GitHub">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.167 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.164 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Categories Column */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Danh mục
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link href="/?category=clothing" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Thời trang
                </Link>
              </li>
              <li>
                <Link href="/?category=electronics" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Thiết bị điện tử
                </Link>
              </li>
              <li>
                <Link href="/?category=shoes" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Giày dép
                </Link>
              </li>
              <li>
                <Link href="/?category=accessories" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Phụ kiện
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service Column */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Hỗ trợ khách hàng
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <a href="#" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Trung tâm trợ giúp
                </a>
              </li>
              <li>
                <a href="#" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Chính sách vận chuyển
                </a>
              </li>
              <li>
                <a href="#" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Chính sách đổi trả
                </a>
              </li>
              <li>
                <a href="#" className="text-sm hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Điều khoản & Bảo mật
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              Đăng ký nhận tin
            </h3>
            <p className="mt-4 text-sm leading-relaxed">
              Nhận thông tin cập nhật mới nhất về các chương trình khuyến mãi và bộ sưu tập độc quyền của chúng tôi.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex max-w-md gap-2">
              <input
                type="email"
                required
                placeholder="Email của bạn..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                className="flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 focus:outline-none dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            {subscribed && (
              <p className="mt-2 text-xs text-green-600 dark:text-green-400 font-medium">
                Cảm ơn bạn! Đăng ký nhận tin thành công.
              </p>
            )}
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} VibeCart Inc. Mọi quyền được bảo lưu.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:underline">Bảo mật</a>
            <a href="#" className="hover:underline">Điều khoản</a>
            <a href="#" className="hover:underline">Sơ đồ trang</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
