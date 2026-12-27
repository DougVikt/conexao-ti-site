export function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function formBool(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "on" || normalized === "true" || normalized === "1";
}

export function formFile(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  if (value && typeof value === "object" && "arrayBuffer" in value) {
    return value as File;
  }
  return null;
}
