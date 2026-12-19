export const ALLOWED_DOMAIN = process.env.EXPO_PUBLIC_ALLOWED_DOMAIN ?? 'hbplus.fit';

export const RESTRICTED_MSG =
  'Access restricted. Please login using your official domain email.';

// Google ka "hd" hint sirf UX ke liye hai (security nahi). Testing mein false rakho,
// final submission se pehle true kar dena.
export const USE_HD_HINT = true;

export const isAllowedEmail = (email?: string | null) =>
  !!email && email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN.toLowerCase()}`);