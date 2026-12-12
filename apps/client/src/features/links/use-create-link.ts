import { InvalidTargetUrlError, normalizeTargetUrl } from "@lapinamk-ls/domain";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { clientEnv } from "../../config/env";
import {
  CreateLinkError,
  type CreateLinkFailure,
  createShortLink,
} from "./api/create-link";
import { dashboardLocation } from "./dashboard-location";
import {
  type StoredCreatedLink,
  saveCreatedLink,
} from "./storage/created-link";

type FieldError = "requiredUrl" | "invalidUrl";
type SubmitError = CreateLinkFailure | "storageFailed" | "navigationFailed";

function validateTargetUrl(value: string): {
  error: FieldError | null;
  targetUrl: string | null;
} {
  if (!value.trim()) {
    return { error: "requiredUrl", targetUrl: null };
  }

  try {
    return { error: null, targetUrl: normalizeTargetUrl(value) };
  } catch (error) {
    if (error instanceof InvalidTargetUrlError) {
      return { error: "invalidUrl", targetUrl: null };
    }

    throw error;
  }
}

export function useCreateLink() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const hasSubmitted = useRef(false);
  const [targetUrl, setTargetUrl] = useState("");
  const [fieldError, setFieldError] = useState<FieldError | null>(null);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [phase, setPhase] = useState<"idle" | "creating" | "continuing">(
    "idle",
  );
  const [createdLink, setCreatedLink] = useState<StoredCreatedLink | null>(
    null,
  );

  function changeTargetUrl(value: string) {
    if (inFlight.current || createdLink) return;

    setTargetUrl(value);
    setSubmitError(null);

    if (hasSubmitted.current) {
      setFieldError(validateTargetUrl(value).error);
    }
  }

  async function submit() {
    if (inFlight.current) return;

    hasSubmitted.current = true;
    const validated = validateTargetUrl(targetUrl);
    setFieldError(validated.error);

    if (validated.targetUrl === null) {
      inputRef.current?.focus();
      return;
    }

    inFlight.current = true;
    setSubmitError(null);

    try {
      let result = createdLink;

      if (!result) {
        setPhase("creating");

        try {
          const response = await createShortLink(
            clientEnv.VITE_API_URL,
            validated.targetUrl,
          );
          result = { ...response, targetUrl: validated.targetUrl };
          setCreatedLink(result);
        } catch (error) {
          setSubmitError(
            error instanceof CreateLinkError ? error.reason : "failed",
          );
          return;
        }
      }

      setPhase("continuing");

      try {
        saveCreatedLink(result);
      } catch {
        setSubmitError("storageFailed");
        return;
      }

      try {
        await navigate(dashboardLocation(result.shortUrl, result.secretCode));
      } catch {
        setSubmitError("navigationFailed");
      }
    } finally {
      inFlight.current = false;
      setPhase("idle");
    }
  }

  const buttonLabel: "create.pending" | "create.continue" | "create.submit" =
    phase === "creating"
      ? "create.pending"
      : createdLink
        ? "create.continue"
        : "create.submit";
  return {
    inputRef,
    targetUrl,
    changeTargetUrl,
    fieldError,
    submitError,
    isPending: phase !== "idle",
    isReadOnly: phase !== "idle" || createdLink !== null,
    buttonLabel,
    submit,
  };
}
