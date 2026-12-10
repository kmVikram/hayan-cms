// app/page.tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard"); // the dashboard decides where each person goes
}
