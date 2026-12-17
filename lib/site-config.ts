export const APP_NAME =
  process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Spornest";

export const MEMBER_FALLBACK_NAME = `${APP_NAME} member`;

export const HOSTING_PROVIDER_NAME =
  process.env.HOSTING_PROVIDER_NAME?.trim() || "Vercel Inc. (EU Region)";

export const HOSTING_PROVIDER_ADDRESS =
  process.env.HOSTING_PROVIDER_ADDRESS?.trim()
  || "440 N Barranca Ave #4133, Covina, CA 91723, USA";

export const HOSTING_PROVIDER_CONTACT =
  process.env.HOSTING_PROVIDER_CONTACT?.trim() || "https://vercel.com/contact";
