// Centralized brand/contact constants — update here to change everywhere.
export const BRAND = {
  name: "ISAAC PARADISE DE PARFUM",
  email: "contact@isaacparadiseparfum.dz",
  phone: "+213 793 90 67 07",
  whatsappNumber: "213793906707", // international format, no + or spaces
  whatsappMessage: "Bonjour ISAAC PARADISE DE PARFUM, j'aimerais en savoir plus sur vos parfums.",
  address: "Alger, Algérie",
  instagram: "https://instagram.com/isaacparadiseparfum",
  facebook: "https://facebook.com/isaacparadiseparfum",
  tiktok: "https://www.tiktok.com/@isaachm191?_r=1&_t=ZS-993bgEJpfIf",
};

export const waLink = (msg?: string) =>
  `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(msg ?? BRAND.whatsappMessage)}`;
