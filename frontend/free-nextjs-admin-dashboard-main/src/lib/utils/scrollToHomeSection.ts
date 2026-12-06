export const PENDING_SCROLL_SECTION_KEY = "hala_pending_scroll_section";

/**
 * Smoothly scrolls to a section on the Home page without appending `#id` to the URL.
 * If called from another route, stores the target section in sessionStorage and navigates to `/`.
 */
export function navigateToHomeSection(
  sectionId: string,
  pathname: string,
  router: { push: (href: string) => void }
) {
  if (pathname === "/" || pathname === "") {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    return;
  }

  try {
    sessionStorage.setItem(PENDING_SCROLL_SECTION_KEY, sectionId);
  } catch {
    // Ignore storage access errors
  }
  router.push("/");
}
