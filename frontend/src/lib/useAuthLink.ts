import { useLocation } from "react-router-dom";

export interface AuthLinkState {
  from?: string;
  note?: string;
}

/** Link props for the auth pages that bring the user back to where they are now. */
export function useAuthLink() {
  const { pathname } = useLocation();
  return (page: "login" | "register", note?: string) => ({
    to: `/${page}`,
    state: { from: pathname, note } satisfies AuthLinkState,
  });
}
