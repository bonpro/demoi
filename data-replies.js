const PROJECT_GREETING_REPLY =
  "NutriBudget AI – Hệ thống đề xuất thực đơn cá nhân hóa và tối ưu chi phí bằng khoa học dữ liệu. Hãy đặt câu hỏi hoặc đính kèm hình ảnh/file để bắt đầu.";

function getOfflineBotReply(question, attachments = []) {
  const q = (question || "").toLowerCase();

  if (attachments.length > 0) {
    const names = attachments.map((a) => a.name).join(", ");
    return `Đã nhận ${attachments.length} tệp đính kèm (${names})${question ? ` cùng câu hỏi: "${question}"` : ""}.`;
  }

  if (!q) {
    return PROJECT_GREETING_REPLY;
  }

  if (q.includes("ức gà") || q.includes("đạm")) {
    return "100g ức gà phi lê có khoảng ~165 kcal và ~31g đạm, ít chất béo — phù hợp cho mục tiêu tăng cơ và giữ dáng.";
  }

  if (q.includes("50.000") || q.includes("tiết kiệm") || q.includes("bữa ăn")) {
    return "Gợi ý bữa ăn tiết kiệm dưới 50.000đ: cơm trắng + 2 quả trứng + đậu phụ + rau xanh luộc, cân đối tinh bột, đạm và chất xơ.";
  }

  return `${PROJECT_GREETING_REPLY}\n\nBạn vừa hỏi: "${question}".`;
}
