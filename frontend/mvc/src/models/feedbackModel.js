export const FEEDBACK_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
export const FEEDBACK_CATEGORIES = ["Suggestion", "Bug", "Other"];

export const feedbackModel = {
  async send({ category, message, user, page }) {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: FEEDBACK_KEY, subject: `KEC LeetBlog feedback: ${category}`, from_name: user.name, email: user.email,
        category, message: message.trim(), page, botcheck: "",
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || "Could not send feedback.");
  },
};
