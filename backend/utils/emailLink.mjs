// Firebase creates email links on <project>.firebaseapp.com. The same page is
// hosted on our site (frontend/public/__/auth/action.html), so point links there.
const ACTION_PATH = "/__/auth/action";

export const toSiteEmailLink = (firebaseLink) => {
  try {
    const link = new URL(firebaseLink);
    const site = new URL(process.env.FRONTEND_URL);

    // Local development doesn't serve the page, so keep Firebase's link there.
    if (site.protocol !== "https:" || link.pathname !== ACTION_PATH) {
      return firebaseLink;
    }

    return `${site.origin}${ACTION_PATH}${link.search}`;
  } catch {
    return firebaseLink;
  }
};
