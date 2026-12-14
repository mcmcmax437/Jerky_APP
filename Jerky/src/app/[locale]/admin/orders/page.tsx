import type { Metadata } from "next";
import { OrderDesk } from "@/components/admin/OrderDesk";
import { listAdminOrders } from "@/features/admin/queries";
import { isOrderStatus } from "@/features/admin/order-status";
import { formatDate } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.orders };
}

export default async function AdminOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, dict } = await readLocale(params);
  const orders = await listAdminOrders({});

  return (
    <div className="px-4 py-6 sm:px-6 lg:p-0">
      {/* Wide screens title the list column instead. */}
      <h1 className="mb-5 text-3xl font-semibold lg:hidden">{dict.admin.orders}</h1>
      <OrderDesk
        locale={locale}
        dict={dict}
        orders={orders.flatMap((order) =>
          isOrderStatus(order.status)
            ? [
                {
                  id: order.id,
                  number: order.number,
                  status: order.status,
                  customerName: order.customerName,
                  phone: order.phone,
                  totalMinor: order.totalMinor,
                  dateLabel: formatDate(order.createdAt, locale),
                },
              ]
            : [],
        )}
      />
    </div>
  );
}
