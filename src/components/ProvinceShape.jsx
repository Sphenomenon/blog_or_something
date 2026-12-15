import Link from "next/link";
import { useSearchParams } from "next/navigation";

// Give each outline its own tightly cropped viewport. The browser can then
// interpolate its actual position and size between the atlas and the margin.
export function ProvinceShape({ region, frame, shared, children }) {
  const [x, y, w, h] = region.bounds;
  const [left, top, width, height] = frame;
  return (
    <svg className="province-shape" viewBox={region.bounds.join(" ")} style={{
      left: (x - left) / width * 100 + "%",
      top: (y - top) / height * 100 + "%",
      width: w / width * 100 + "%",
      height: h / height * 100 + "%",
      viewTransitionName: shared ? `province-${region.name}` : undefined
    }}>
      {children}
    </svg>
  );
}

function JourneyStops({ stops }) {
  const [start, end] = stops;
  return (
    <g className="journey-stops">
      {end && <line x1={start.point[0]} y1={start.point[1]} x2={end.point[0]} y2={end.point[1]} pathLength="1" />}
      {stops.map(({ city, point: [x, y] }) => (
        <circle key={city} cx={x} cy={y} r="1.1" />
      ))}
    </g>
  );
}

export function ProvinceBookmark({ regions, provinces, journey }) {
  const selected = useSearchParams().get("province");
  const matching = regions.find(({ name }) => name === selected);
  const shown = matching ? [matching] : regions.filter(({ name }) => provinces.includes(name));
  if (!shown.length) return null;

  const bounds = shown.map(({ bounds }) => bounds);
  const left = Math.min(...bounds.map(([x]) => x));
  const top = Math.min(...bounds.map(([, y]) => y));
  const width = Math.max(...bounds.map(([x, , w]) => x + w)) - left;
  const height = Math.max(...bounds.map(([, y, , h]) => y + h)) - top;
  const name = shown.map((region) => region.name).join("、");
  const stops = journey && shown.flatMap((region) => region.stops ?? []);
  const filter = shown.length === 1 ? `?province=${encodeURIComponent(name)}` : "";

  return (
    <Link prefetch={false} className="province-bookmark" href={`/sections/travel${filter}`}
      aria-label={`返回${name}游记地图`} title={`返回${name}游记地图`}>
      <span aria-hidden="true" style={{ aspectRatio: width / height, width: Math.min(1, width / height) * 100 + "%" }}>
        {shown.map((region) => (
          <ProvinceShape key={region.name} region={region} frame={[left, top, width, height]} shared>
            <path d={region.outline} data-province={region.name} />
            {journey && region.stops && <JourneyStops stops={region.stops} />}
          </ProvinceShape>
        ))}
      </span>
      <small>
        {stops?.length === 2 ? <>
          <span>{stops[0].city}</span><span>{stops[1].city}</span>
        </> : stops?.[0]?.city ?? name}
      </small>
    </Link>
  );
}
