const ALLOWED_CUSTOMER_DESTINATIONS = ["/checkout", "/account", "/orders"] as const;

export function safeCustomerRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/account";
  }
  return ALLOWED_CUSTOMER_DESTINATIONS.some(
    (route) => value === route || value.startsWith(`${route}/`),
  )
    ? value
    : "/account";
}
