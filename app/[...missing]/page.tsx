import { notFound } from "next/navigation";

/** Routes unknown paths through the app, so leaving the 404 page keeps the scene alive. */
export default function Missing() {
  notFound();
}

export { metadata } from "../not-found";
