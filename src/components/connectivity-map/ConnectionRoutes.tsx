import { useMapContext } from "react-simple-maps";
import { arc } from "./map-data";
import type { MapRoute } from "./map-types";

interface Props { routes: MapRoute[]; highlight: string; unit: number; animated: boolean }

export function ConnectionRoutes({ routes, highlight, unit, animated }: Props) {
  const { projection } = useMapContext();
  return (
    <g aria-hidden data-testid="map-routes" pointerEvents="none">
      {routes.map((route, index) => {
        const from = projection([route.from.longitude, route.from.latitude]);
        const to = projection([route.to.longitude, route.to.latitude]);
        if (!from || !to) return null;
        const d = arc(from, to);
        const lit = route.from.code === highlight || route.to.code === highlight;
        const color = lit ? "#FFC928" : "var(--map-route)";
        return (
          <g key={route.id} style={{ transition: "opacity 200ms" }} opacity={lit ? 1 : 0.45}>
            {lit && <path d={d} fill="none" stroke="var(--map-sea)" strokeWidth={5 * unit} strokeOpacity={0.55} />}
            <path d={d} fill="none" stroke={color} strokeWidth={(lit ? 2 : 1.2) * unit} strokeLinecap="round" strokeDasharray={`${5 * unit} ${5 * unit}`}>
              {animated && <animate attributeName="stroke-dashoffset" from={20 * unit} to={0} dur={lit ? "0.9s" : "1.8s"} repeatCount="indefinite" />}
            </path>
            {animated && (
              <circle r={(lit ? 3.4 : 2.2) * unit} fill={color} stroke={lit ? "#14243B" : "none"} strokeWidth={unit}>
                <animateMotion path={d} dur={`${3 + (index % 4) * 0.7}s`} begin={`${index * -0.6}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.6 1" />
              </circle>
            )}
          </g>
        );
      })}
    </g>
  );
}
