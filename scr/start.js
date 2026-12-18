import { createStart } from "@tanstack/react-start";

// The application uses browser-local authentication and storage; no Base44 request
// headers or platform middleware are required.
export const startInstance = createStart(() => ({}));
