export type ProfileActionResult =
  | { status: "error"; code: "PROFILE_VALIDATION" | "PROFILE_SESSION" | "PROFILE_SAVE_FAILED" }
  | { status: "success"; code: "PROFILE_SAVED" }
