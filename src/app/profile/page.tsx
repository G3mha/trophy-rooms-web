import { redirect } from "next/navigation";

// The profile is edited in place now, on the trophy room. Old links land there.
export default function EditProfilePage() {
  redirect("/trophy-room?edit");
}
