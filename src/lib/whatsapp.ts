/** Opens a WhatsApp chat with the shop. The customer still presses send there. */
export const waLink = (number: string, text = "") => `https://wa.me/${number.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
