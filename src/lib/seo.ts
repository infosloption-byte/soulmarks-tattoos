// Verified public studio information from the approved website.
// Do not add street address, hours, prices, reviews or artist identities until confirmed.
export const siteInfo = {
  name: "Soulmarks Tattoos",
  origin: "https://soulmarks-tattoos.vercel.app",
  locality: "New Lynn",
  region: "Auckland",
  country: "New Zealand",
  countryCode: "NZ",
  whatsapp: "https://wa.me/64220198928",
  whatsappNumber: "+64 22 019 8928",
  instagram: "https://www.instagram.com/soulmarks_tattoo/",
  description: "Tattoo studio in New Lynn, Auckland, New Zealand. Explore real studio work and illustrative tattoo design concepts, and discuss your tattoo idea directly with Soulmarks.",
} as const;
export const isPreview = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production");
export function canonicalURL(route: string) { return siteInfo.origin + (route ? "/" + route + "/" : "/"); }
export const studioImage = { url: "/media/studio.webp", width: 1448, height: 1086, alt: "Soulmarks tattoo studio interior in New Lynn, New Zealand", type: "image/webp" };
export const oniImage = { url: "/media/oni-flame-1.webp", width: 1170, height: 1170, alt: "Oni Flame Japanese-inspired black and grey mask tattoo", type: "image/webp" };
export const brandImage = { url: "/assets/logo.webp", width: 915, height: 872, alt: "Soulmarks Tattoos emblem", type: "image/webp" };
export const projectInfo = {
  "oni-flame": { name: "Oni Flame", genre: "Black & grey", description: "A Japanese-inspired black and grey mask tattoo on the upper arm. Explore three photographs of real Soulmarks studio work from different angles.", real: true },
  "night-flight": { name: "Night flight", genre: "Blackwork", description: "A symmetrical moth tattoo design study with bold contrast and ornamental detail. Illustrative concept, not a completed client tattoo.", real: false },
  "through-the-thorn": { name: "Through the thorn", genre: "Blackwork", description: "A dagger-inspired tattoo design study of strength and delicate botanical elements. Illustrative concept, not a completed client tattoo.", real: false },
  "still-blooming": { name: "Still blooming", genre: "Fine line", description: "A botanical rose tattoo design study with delicate linework. Illustrative concept, not a completed client tattoo.", real: false },
  "inner-orbit": { name: "Inner orbit", genre: "Geometric", description: "A tattoo design study of balance, symmetry and circular forms. Illustrative concept, not a completed client tattoo.", real: false },
} as const;
export type ProjectSlug = keyof typeof projectInfo;
export const portfolioOrder: ProjectSlug[] = ["oni-flame","night-flight","through-the-thorn","still-blooming","inner-orbit"];
export function getProjectInfo(slug: string) { return Object.prototype.hasOwnProperty.call(projectInfo, slug) ? projectInfo[slug as ProjectSlug] : undefined; }
const primaryPages: Record<string,{title:string;description:string;label:string;image:typeof studioImage}> = {
  "": { title: "Tattoo Studio in New Lynn, Auckland | Soulmarks Tattoos", description: siteInfo.description, label:"Home", image:studioImage },
  "works": { title: "Tattoo Portfolio & Design Concepts | Soulmarks Tattoos", description: "Explore real Soulmarks tattoo work and clearly labelled blackwork, fine line and geometric tattoo design concepts in New Lynn, Auckland.", label:"Our work", image:oniImage },
  "studio": { title: "Our Tattoo Studio in New Lynn, Auckland | Soulmarks", description: "Discover the philosophy and studio space behind Soulmarks Tattoos in New Lynn, Auckland, New Zealand. Discuss your tattoo idea with the studio.", label:"The studio", image:studioImage },
  "process": { title: "Tattoo Consultation, Process & Aftercare | Soulmarks", description: "Learn about the tattoo process, from sharing your idea and discussing the design to preparation and aftercare. Contact Soulmarks Tattoos in New Lynn.", label:"The process", image:brandImage },
  "contact": { title: "Tattoo Enquiries in New Lynn, Auckland | Soulmarks", description: "Contact Soulmarks Tattoos in New Lynn, Auckland. Prepare a tattoo enquiry and send it through WhatsApp or Instagram to discuss pricing and availability.", label:"Contact", image:studioImage },
};
export function seoFor(route:string, fallback:{title:string;description:string}) {
  const page = primaryPages[route];
  if (page) return page;
  const project = route.startsWith("works/") ? getProjectInfo(route.slice(6)) : undefined;
  if (project) return { title: project.name + (project.real ? " Tattoo | Soulmarks Tattoos" : " Tattoo Concept | Soulmarks Tattoos"), description:project.description, label:project.name, image:project.real ? oniImage : brandImage };
  return {...fallback,label:fallback.title,image:brandImage};
}
