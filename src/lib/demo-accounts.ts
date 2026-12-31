export interface SeededAccountInfo {
  name: string;
  email: string;
  password: string;
  roleHint: string;
  avatarColor: string;
}

export const DEMO_PASSWORD = "password123";

export const DEMO_ACCOUNTS: SeededAccountInfo[] = [
  {
    name: "Vrushab Kudchi",
    email: "kudchivrushab@gmail.com",
    password: DEMO_PASSWORD,
    roleHint: "Lead / Demo Owner",
    avatarColor: "#4F46E5",
  },
  {
    name: "Alice Chen",
    email: "alice@ajaia.dev",
    password: DEMO_PASSWORD,
    roleHint: "Product Lead",
    avatarColor: "#2563EB",
  },
  {
    name: "Bob Patel",
    email: "bob@ajaia.dev",
    password: DEMO_PASSWORD,
    roleHint: "Engineering",
    avatarColor: "#0D9488",
  },
  {
    name: "Carol Rivera",
    email: "carol@ajaia.dev",
    password: DEMO_PASSWORD,
    roleHint: "Design",
    avatarColor: "#7C3AED",
  },
];
