import { TopBar } from "@/components/top-bar"
import { Navbar } from "@/components/navbar"

/**
 * Global Header component
 * Combines TopBar and Navbar - used across all pages
 */
export function Header() {
  return (
    <>
      <TopBar />
      <Navbar />
    </>
  )
}
