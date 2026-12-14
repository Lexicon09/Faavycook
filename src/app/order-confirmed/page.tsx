import { Suspense } from "react";
import { OrderConfirmedClient } from "@/components/OrderConfirmedClient";

async function OrderConfirmedContent({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;
  const ref = typeof params.ref === "string" ? params.ref : "";
  return <OrderConfirmedClient paystackRef={ref} />;
}

export default function OrderConfirmedPage({
  searchParams,
}: PageProps<"/order-confirmed">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#FFFFFF] px-4 text-sm font-medium text-[#2B140E]/70">
          Loading confirmation...
        </div>
      }
    >
      <OrderConfirmedContent searchParams={searchParams} />
    </Suspense>
  );
}
