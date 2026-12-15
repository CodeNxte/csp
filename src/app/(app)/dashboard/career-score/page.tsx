import { redirect } from "next/navigation";

/** Legacy route - Career Score moved to top-level `/career-score`. */
export default function Page() {
  redirect("/career-score");
}
