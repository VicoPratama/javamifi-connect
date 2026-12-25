import { cn } from "@/lib/utils";

/** Product drawings made for this project. The code pattern is decorative and cannot be scanned. */
const CODE = ["1111101011111", "1000100110001", "1010101010101", "1000100010001", "1111101011111", "0000011000000", "1011010110101", "0100101001010", "1111100101101", "1000101100010", "1010100011011", "1000101010100", "1111101101011"];
const text = { fontFamily: "var(--font-display)", fontWeight: 800 } as const;

export function PhoneArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 300" className={cn("drop-shadow-xl", className)} aria-hidden>
      <rect width="150" height="300" rx="26" fill="#0e1829" />
      <rect x="6" y="6" width="138" height="288" rx="21" fill="#00b0f0" />
      <circle cx="75" cy="262" r="120" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="16" />
      <circle cx="75" cy="262" r="84" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="16" />
      <rect x="54" y="14" width="42" height="11" rx="5.5" fill="#0e1829" />
      <text x="75" y="54" textAnchor="middle" fontSize="15" fill="#0e1829" style={text}>JavaMifi</text>
      <rect x="28" y="66" width="94" height="40" rx="20" fill="#ffe600" />
      <text x="75" y="94" textAnchor="middle" fontSize="24" fill="#0e1829" style={text}>eSIM</text>
      <rect x="25" y="122" width="100" height="100" rx="14" fill="#fff" />
      <g fill="#0e1829">{CODE.flatMap((row, y) => [...row].map((on, x) => on === "1" && <rect key={`${x}-${y}`} x={36 + x * 6} y={133 + y * 6} width="6.1" height="6.1" />))}</g>
      <rect x="30" y="240" width="90" height="28" rx="14" fill="#0e1829" />
      <text x="75" y="258.5" textAnchor="middle" fontSize="12" fill="#fff" style={text}>Scan to install</text>
    </svg>
  );
}

export function PocketWifiArt({ className, label = "Japan" }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 150 240" className={cn("drop-shadow-xl", className)} aria-hidden>
      <rect width="150" height="240" rx="24" fill="#0e1829" />
      <rect x="3" y="3" width="144" height="234" rx="21" fill="none" stroke="#3a4a66" strokeWidth="2" />
      <rect x="15" y="16" width="120" height="130" rx="13" fill="#05090f" />
      <g fill="#00b0f0"><rect x="101" y="32" width="4" height="6" rx="1" /><rect x="107" y="29" width="4" height="9" rx="1" /><rect x="113" y="26" width="4" height="12" rx="1" /><rect x="119" y="23" width="4" height="15" rx="1" /></g>
      <text x="27" y="38" fontSize="12" fill="#b9d4e6" style={text}>{label}</text>
      <text x="75" y="86" textAnchor="middle" fontSize="21" fill="#fff" style={text}>Unlimited</text>
      <rect x="37" y="97" width="76" height="4" rx="2" fill="#00b0f0" />
      <text x="75" y="126" textAnchor="middle" fontSize="11" fill="#ffe600" style={text}>5 devices online</text>
      <text x="75" y="172" textAnchor="middle" fontSize="13" fill="#fff" style={text}>JavaMifi</text>
      <circle cx="75" cy="203" r="17" fill="none" stroke="#00b0f0" strokeWidth="3" />
    </svg>
  );
}

export function SimArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 230 160" className={cn("drop-shadow-xl", className)} aria-hidden>
      <rect width="230" height="146" rx="16" fill="#ffe600" />
      <g fill="none" stroke="#0e1829" strokeOpacity=".1" strokeWidth="11"><circle cx="226" cy="146" r="46" /><circle cx="226" cy="146" r="78" /><circle cx="226" cy="146" r="110" /></g>
      <text x="20" y="38" fontSize="20" fill="#0e1829" style={text}>JavaMifi</text>
      <text x="20" y="58" fontSize="12" fill="#0e1829" style={text}>Travel SIM</text>
      <path d="M20 84a9 9 0 0 1 9-9h38l17 17v33a9 9 0 0 1-9 9H29a9 9 0 0 1-9-9z" fill="#fff" />
      <rect x="32" y="93" width="38" height="30" rx="6" fill="#e2b400" /><path d="M32 108h12m14 0h12M44 93v30m14-30v30" stroke="#8a6d00" strokeWidth="1.5" />
    </svg>
  );
}

/** Signal rings used behind products and on brand panels. */
export const Rings = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={cn("pointer-events-none absolute", className)} fill="none" stroke="currentColor" strokeWidth="26" aria-hidden>
    <circle cx="400" cy="400" r="110" /><circle cx="400" cy="400" r="190" /><circle cx="400" cy="400" r="270" /><circle cx="400" cy="400" r="350" />
  </svg>
);
