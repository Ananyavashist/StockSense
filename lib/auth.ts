export const DEMO_USERNAME = "ajoss";
export const DEMO_PASSWORD = "ajoss@hackathon";

export function credentialsMatch(username: string, password: string) {
  return username.trim() === DEMO_USERNAME && password === DEMO_PASSWORD;
}
