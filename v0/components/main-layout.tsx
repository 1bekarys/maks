import { Header } from "@/components/header"

/**
 * MainLayout Component
 * Wraps all pages with the global Header
 * Used in the root layout to provide consistent header across all pages
 */
export function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <Header />
      <main>{children}</main>
    </>
  )
}
