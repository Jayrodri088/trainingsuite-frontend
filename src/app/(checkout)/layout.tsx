import { Header } from "@/components/layout/header";

// Checkout results are short confirmation screens: header only, no footer.
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
    </div>
  );
}
