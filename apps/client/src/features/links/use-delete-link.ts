import { useNavigate, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { clientEnv } from "../../config/env";
import { deleteLink } from "./api/delete-link";
import { DashboardAccessError } from "./api/get-dashboard";
import { parseShortLinkCode } from "./dashboard-location";

export function useDeleteLink(
  shortUrl: string,
  editCode: string,
  isDeleted: boolean,
) {
  const router = useRouter();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const inFlight = useRef(false);
  const [isPending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    if (inFlight.current || isDeleted) return;
    if (!window.confirm(t("dashboard.deletePrompt"))) return;
    inFlight.current = true;
    setPending(true);
    setFailed(false);
    try {
      const code = parseShortLinkCode(shortUrl);
      if (!code) throw new DashboardAccessError();
      await deleteLink(clientEnv.VITE_API_URL, code, editCode);
      await router.invalidate();
    } catch (error) {
      if (error instanceof DashboardAccessError)
        await navigate({ to: "/404", replace: true });
      else setFailed(true);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return { isPending, failed, remove };
}
