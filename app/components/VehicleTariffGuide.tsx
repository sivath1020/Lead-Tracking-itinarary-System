import { FLEET_RATE_GUIDE, INTERSTATE_PERMIT_GUIDE } from "@/app/lib/itinerary";
import { formatMasterPrice } from "@/app/lib/itineraryMasterData";

const cell = "border-b border-slate-200 px-3 py-2.5";
const columns = "bg-violet-50 text-violet-950";

export default function VehicleTariffGuide({ search }: { search: string }) {
  const rates = FLEET_RATE_GUIDE.filter((vehicle) => vehicle.name.toLowerCase().includes(search));
  const permits = INTERSTATE_PERMIT_GUIDE.filter((permit) => rates.some((vehicle) => vehicle.name.startsWith(permit.vehicle)));

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm" aria-label="Vehicle tariff and permit guide">
      <h3 className="font-bold text-slate-900">Vehicle Tariffs</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[35rem] text-left text-sm">
          <thead className={columns}><tr>
            <th scope="col" className={cell}>Vehicle</th>
            <th scope="col" className={cell}>Up to 400 km/day<br />Day rent + per km</th>
            <th scope="col" className={cell}>Above 400 km/day<br />Per km + driver pay</th>
          </tr></thead>
          <tbody>
            {rates.map((vehicle) => <tr key={vehicle.id}>
              <th scope="row" className={cell}>{vehicle.name}</th>
              <td className={cell}>{formatMasterPrice(vehicle.dayRentUpTo400)} + {formatMasterPrice(vehicle.perKmUpTo400)}/km</td>
              <td className={cell}>{vehicle.flatPerKmAbove400 === null || vehicle.driverPayAbove400 === null
                ? "No flat rate"
                : formatMasterPrice(vehicle.flatPerKmAbove400) + "/km + " + formatMasterPrice(vehicle.driverPayAbove400)}</td>
            </tr>)}
            {!rates.length && <tr><td className={cell} colSpan={3}>No matching vehicle tariffs.</td></tr>}
          </tbody>
        </table>
      </div>
      {rates.some((vehicle) => vehicle.id === "urbania-ac") &&
        <p className="text-sm text-slate-600">Urbania AC uses day rent plus per-kilometre pricing at all distances.</p>}
      {permits.length > 0 && <>
        <h3 className="font-bold text-slate-900">Interstate Permit Guide</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[22rem] text-left text-sm">
            <thead className={columns}><tr>
              <th scope="col" className={cell}>Vehicle</th>
              <th scope="col" className={cell}>Kerala</th>
              <th scope="col" className={cell}>Karnataka</th>
            </tr></thead>
            <tbody>{permits.map((permit) => <tr key={permit.vehicle}>
              <th scope="row" className={cell}>{permit.vehicle}</th>
              <td className={cell}>{formatMasterPrice(permit.kerala)}</td>
              <td className={cell}>{formatMasterPrice(permit.karnataka)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </section>
  );
}
