// Brand/contact values come from src/config/store.ts — edit them there.
import { STORE } from "@/config/store";

export const BRAND = {
  ...STORE,
  whatsappMessage: `Bonjour ${STORE.name}, j'aimerais en savoir plus sur vos parfums.`,
};

export const waLink = (msg?: string) =>
  `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(msg ?? BRAND.whatsappMessage)}`;
