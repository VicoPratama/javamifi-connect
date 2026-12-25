import { cn } from "@/lib/utils";

const CLOUDS = [
  "-left-14 top-[41%] w-44 opacity-30 [animation-duration:26s] max-lg:hidden",
  "left-[43%] top-[7%] w-40 opacity-35 [animation-duration:32s] max-lg:-left-8 max-lg:top-[2%] max-lg:w-24",
  "left-[49%] top-[24%] w-24 opacity-25 [animation-duration:22s] [animation-direction:alternate-reverse] max-lg:left-[82%] max-lg:top-[15%]",
  "-right-10 top-[9%] w-56 opacity-35 [animation-duration:30s] [animation-direction:alternate-reverse] max-lg:-right-10 max-lg:top-[1%] max-lg:w-28",
  "right-[-3%] top-[70%] w-64 opacity-40 [animation-duration:36s] max-lg:-right-8 max-lg:top-[31%] max-lg:w-28",
  "left-[38%] bottom-[5%] w-72 opacity-30 [animation-duration:40s] [animation-direction:alternate-reverse] max-lg:hidden",
];

/** Background of the first screen. Only transforms move, so the browser never repaints it. */
export function Sky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 overflow-hidden text-white">
      {CLOUDS.map((place) => (
        <svg key={place} viewBox="0 0 200 80" fill="currentColor" className={cn("sky-move absolute animate-cloud", place)}>
          <circle cx="58" cy="50" r="27" /><circle cx="98" cy="35" r="34" /><circle cx="140" cy="49" r="26" /><rect x="8" y="50" width="184" height="28" rx="14" />
        </svg>
      ))}
      <div className="sky-move absolute -left-44 top-5 flex w-40 animate-cross items-center max-lg:top-3">
        <span className="h-0.5 flex-1 bg-gradient-to-r from-transparent to-white" />
        <svg viewBox="-14 -12 28 24" fill="currentColor" className="w-6"><path d="M13 0 9-2H3l-6-9h-3l3 9h-5l-2-3h-2l1 5-1 5h2l2-3h5l-3 9h3l6-9h6z" /></svg>
      </div>
    </div>
  );
}

/** Dashed flight paths circling the globe. */
export function Orbits() {
  return (
    <svg aria-hidden viewBox="-100 -100 200 200" fill="none" stroke="white" className="sky-move pointer-events-none absolute -inset-[22%] -z-10 animate-orbit">
      <circle r="76" strokeWidth=".45" strokeDasharray="2.2 2.2" opacity=".75" /><circle r="93" strokeWidth=".35" strokeDasharray="1.2 3" opacity=".6" />
      <g fill="white" stroke="none"><path transform="rotate(-35) translate(0 -76) scale(.3)" d="M13 0 9-2H3l-6-9h-3l3 9h-5l-2-3h-2l1 5-1 5h2l2-3h5l-3 9h3l6-9h6z" /><path transform="rotate(148) translate(0 -93) scale(.26)" d="M13 0 9-2H3l-6-9h-3l3 9h-5l-2-3h-2l1 5-1 5h2l2-3h5l-3 9h3l6-9h6z" /><circle cx="76" r="1" /><circle cx="-93" r=".9" /></g>
    </svg>
  );
}
