/** Chuyển thông báo lỗi tiếng Anh của Supabase sang tiếng Việt dễ hiểu. */
export function translateAuthError(message: string): string {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng.";
  }
  if (text.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư hoặc liên hệ quản trị viên.";
  }
  if (text.includes("user not found")) {
    return "Không tìm thấy tài khoản với email này.";
  }
  if (text.includes("rate limit") || text.includes("too many")) {
    return "Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.";
  }
  if (text.includes("auth session missing")) {
    return "Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Hãy yêu cầu lại email đặt lại mật khẩu.";
  }
  if (text.includes("new password should be different")) {
    return "Mật khẩu mới phải khác mật khẩu hiện tại.";
  }
  if (text.includes("password should be at least")) {
    return "Mật khẩu quá ngắn. Vui lòng dùng ít nhất 6 ký tự.";
  }
  if (text.includes("unable to validate email") || text.includes("invalid email")) {
    return "Email không hợp lệ.";
  }
  if (text.includes("signup") && text.includes("disabled")) {
    return "Chức năng đăng ký đang bị tắt. Vui lòng liên hệ quản trị viên.";
  }

  return message;
}
