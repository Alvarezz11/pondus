const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' };
const I = (paths) => (props) => <svg {...P} {...props}>{paths}</svg>;

export const Home = I(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>);
export const Dumbbell = I(<><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" /></>);
export const Calendar = I(<><rect x="3" y="4.5" width="18" height="16.5" rx="3" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></>);
export const Chart = I(<><path d="M4 20h16" /><path d="M7 16v-5M12 16V6M17 16v-8" /></>);
export const User = I(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>);
export const Plus = I(<path d="M12 5v14M5 12h14" />);
export const Minus = I(<path d="M5 12h14" />);
export const Search = I(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const ChevronLeft = I(<path d="m15 18-6-6 6-6" />);
export const ChevronRight = I(<path d="m9 18 6-6-6-6" />);
export const ChevronUp = I(<path d="m18 15-6-6-6 6" />);
export const ChevronDown = I(<path d="m6 9 6 6 6-6" />);
export const Edit = I(<><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>);
export const Check = I(<path d="M20 6 9 17l-5-5" />);
export const X = I(<path d="M18 6 6 18M6 6l12 12" />);
export const Trash = I(<><path d="M4 7h16M10 11v6M14 11v6" /><path d="M5 7l1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-13M9 7V4h6v3" /></>);
export const Flame = I(<path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5 3.5-6.5.3 1.6 1.2 2.6 2.2 3C10.3 8 11.5 5 14 3c0 3 5 5.5 5 11.5C19 18.3 16 21 12 21Z" />);
/** Fuego relleno en el color de acento (o el del texto con `plain`) */
export function Fire({ plain, ...p }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill={plain ? 'currentColor' : 'var(--accent)'} {...p}><path d="M12 22c-4.300 0-7.500-2.900-7.500-7.100 0-3.200 2.100-5.300 3.700-6.900.3 1.700 1.200 2.700 2.200 3.100C10 7.700 11.300 4.300 14 2c0 3.200 5.500 6 5.500 12.500C19.500 19 16.300 22 12 22Z" /></svg>;
}
export const Trophy = I(<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z" /></>);
export const Bolt = I(<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />);
export const Target = I(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>);
export const Download = I(<><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></>);
export const Upload = I(<><path d="M12 20V9M7 14l5-5 5 5M5 4h14" /></>);
export const Logout = I(<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>);
export const Lock = I(<><rect x="4" y="10.5" width="16" height="10.5" rx="2.5" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></>);
export const Users = I(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 15c1.6.7 2.6 2.2 3 5" /></>);
export const Layers = I(<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>);
export const Repeat = I(<><path d="m17 2 4 4-4 4" /><path d="M3 11V9a3 3 0 0 1 3-3h15" /><path d="m7 22-4-4 4-4" /><path d="M21 13v2a3 3 0 0 1-3 3H3" /></>);
export const Clock =I(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const Note = I(<><path d="M5 3h10l4 4v14H5z" /><path d="M9 12h6M9 16h4" /></>);
export const Archive = I(<><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" /></>);

export const Settings = I(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>);
export const Sun = I(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const Moon = I(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />);
export const Monitor = I(<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>);

export function Logo(props) {
  return (
    <svg viewBox="0 0 512 512" fill="currentColor" {...props}>
      <rect x="96" y="176" width="44" height="160" rx="14" /><rect x="150" y="146" width="48" height="220" rx="16" />
      <rect x="314" y="146" width="48" height="220" rx="16" /><rect x="372" y="176" width="44" height="160" rx="14" />
      <rect x="190" y="236" width="132" height="40" rx="10" />
    </svg>
  );
}
