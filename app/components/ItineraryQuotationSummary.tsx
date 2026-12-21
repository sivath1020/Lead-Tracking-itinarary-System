import { formatQuotationMoney, getQuotationPricing, type ItineraryFormState } from "@/app/lib/itinerary";

export default function ItineraryQuotationSummary({ form }: { form: ItineraryFormState }) {
  const { transport, hotels, activitiesTotal, profit, packageCharges, discount, subtotal, taxRate, gst, total, override } = getQuotationPricing(form);
  const money = (amount: number) => formatQuotationMoney(amount, form.pricing_details.currency);
  const rows = [
    ["Transport Price", transport],
    ["Total Hotel Charges", hotels],
    ...(activitiesTotal ? [["Activities", activitiesTotal] as const] : []),
    ...(packageCharges ? [["Other Package Charges", packageCharges] as const] : []),
    ...(profit ? [["Profit", profit] as const] : []),
    ...(discount ? [["Discount", -discount] as const] : []),
    ["Total Before GST", subtotal],
    [`GST (${taxRate}%)`, gst],
    ...(override !== null ? [["Manual Total Adjustment", Math.round((total - subtotal - gst) * 100) / 100] as const] : []),
    ["Total After GST", total],
  ] as const;

  return (
    <table className="itinerary-quotation w-full border-collapse text-sm">
      <tbody>
        {rows.map(([label, amount], index) => (
          <tr key={label} className={index === rows.length - 1 ? "border-t border-slate-300 font-bold" : "border-b border-slate-100"}>
            <th scope="row" className="py-2 pr-3 text-left font-semibold">{label}</th>
            <td className="py-2 text-right tabular-nums">{money(amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
