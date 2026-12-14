export const DEMO_USERNAME = "john";
export const DEMO_PASSWORD = "demo";

export function credentialsMatch(username: string, password: string) {
  return username.trim() === DEMO_USERNAME && password === DEMO_PASSWORD;
}
